import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, test } from 'node:test';
import { crearApi } from './app';

const PRODUCTO = {
  sku: 'MED-0001',
  codigoBarras: '77500001',
  nombre: 'Paracetamol 500mg',
  categoria: 'Analgésicos',
  costoCompra: 4.5,
  precioVenta: 8,
  stockMinimo: 5,
  esPerecedero: false,
  fechaVencimiento: null,
};

let servidor: Server;

beforeEach(async () => {
  servidor = crearApi({ productos: [], movimientos: [] }).listen(0);
  await new Promise((listo) => servidor.once('listening', listo));
});
afterEach(() => servidor.close());

async function pedir(metodo: string, ruta: string, cuerpo?: object, rol = 'ADMIN') {
  const { port } = servidor.address() as AddressInfo;
  const res = await fetch(`http://localhost:${port}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Rol': rol, Connection: 'close' },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  const texto = await res.text();
  return { estado: res.status, datos: texto ? JSON.parse(texto) : null };
}

const crearProducto = async () => (await pedir('POST', '/productos', PRODUCTO)).datos;
const mover = (productoId: string, tipo: string, cantidad: number) =>
  pedir('POST', '/movimientos', { productoId, tipo, cantidad, motivo: 'Prueba' }, 'OPERADOR');

test('rechaza SKU y código de barras duplicados', async () => {
  await crearProducto();
  assert.equal((await pedir('POST', '/productos', PRODUCTO)).estado, 409);
  const otroSku = { ...PRODUCTO, sku: 'MED-0002' };
  assert.equal((await pedir('POST', '/productos', otroSku)).estado, 409);
});

test('calcula el stock desde el kardex y nunca lo deja negativo', async () => {
  const { id } = await crearProducto();
  await mover(id, 'ENTRADA', 10);
  await mover(id, 'SALIDA', 4);
  assert.equal((await mover(id, 'MERMA', 7)).estado, 409);
  assert.equal((await pedir('GET', `/productos/${id}`)).datos.stockActual, 6);
});

test('no permite editar el stock ni el SKU directamente', async () => {
  const { id } = await crearProducto();
  const cambios = { ...PRODUCTO, sku: 'XXX-9999', stockActual: 999 };
  const { datos } = await pedir('PUT', `/productos/${id}`, cambios);
  assert.equal(datos.stockActual, 0);
  assert.equal(datos.sku, 'MED-0001');
});

test('los movimientos son inmutables y se corrigen una sola vez con el inverso', async () => {
  const { id } = await crearProducto();
  const { datos: entrada } = await mover(id, 'ENTRADA', 10);
  assert.equal((await pedir('DELETE', `/movimientos/${entrada.id}`)).estado, 405);
  assert.equal((await pedir('PATCH', `/movimientos/${entrada.id}`, {})).estado, 405);
  assert.equal((await pedir('POST', `/movimientos/${entrada.id}/reversion`)).estado, 201);
  assert.equal((await pedir('POST', `/movimientos/${entrada.id}/reversion`)).estado, 409);
  assert.equal((await pedir('GET', `/productos/${id}`)).datos.stockActual, 0);
});

test('borrado lógico si hay historial; físico si no lo hay', async () => {
  const { id } = await crearProducto();
  await mover(id, 'ENTRADA', 1);
  await pedir('DELETE', `/productos/${id}`);
  assert.equal((await pedir('GET', `/productos/${id}`)).datos.activo, false);

  const otro = { ...PRODUCTO, sku: 'MED-0002', codigoBarras: '77500002' };
  const { datos } = await pedir('POST', '/productos', otro);
  await pedir('DELETE', `/productos/${datos.id}`);
  assert.equal((await pedir('GET', `/productos/${datos.id}`)).estado, 404);
});

test('el operador no puede crear ni eliminar productos', async () => {
  assert.equal((await pedir('POST', '/productos', PRODUCTO, 'OPERADOR')).estado, 403);
  const { id } = await crearProducto();
  assert.equal((await pedir('DELETE', `/productos/${id}`, undefined, 'OPERADOR')).estado, 403);
});
