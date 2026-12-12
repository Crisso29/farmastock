import { calcularStock, tipoInverso } from '@compartido/movimiento';
import { esStockCritico, productoSchema } from '@compartido/producto';
import { ENTRADA, PRODUCTO } from './datos';
import { agregarEscaneo, calcularAjustes, diferencia } from '../app/conteo/conteo.reglas';

describe('Reglas de negocio', () => {
  it('escanear el mismo código suma 1 en vez de repetir la fila', () => {
    const lineas = agregarEscaneo(agregarEscaneo([], PRODUCTO), PRODUCTO);
    expect(lineas).toEqual([{ producto: PRODUCTO, contado: 2 }]);
    expect(diferencia(lineas[0])).toBe(-10);
  });

  it('los ajustes del conteo usan el stock vigente, no el que había al escanear', () => {
    const vigente = { ...PRODUCTO, stockActual: 3 };
    const [ajuste] = calcularAjustes([{ producto: PRODUCTO, contado: 5 }], [vigente]);
    expect(ajuste.tipo).toBe('ENTRADA');
    expect(ajuste.cantidad).toBe(2);
    expect(calcularAjustes([{ producto: PRODUCTO, contado: 3 }], [vigente])).toEqual([]);
  });

  it('el stock es la suma de entradas menos salidas y mermas', () => {
    const stock = calcularStock([
      { tipo: 'ENTRADA', cantidad: 10 },
      { tipo: 'SALIDA', cantidad: 3 },
      { tipo: 'MERMA', cantidad: 2 },
    ]);
    expect(stock).toBe(5);
  });

  it('el inverso de una salida es una entrada y viceversa', () => {
    expect(tipoInverso('SALIDA')).toBe('ENTRADA');
    expect(tipoInverso('ENTRADA')).toBe('SALIDA');
  });

  it('el stock es crítico cuando iguala al mínimo', () => {
    expect(esStockCritico({ stockActual: 5, stockMinimo: 5 })).toBeTrue();
    expect(esStockCritico({ stockActual: 6, stockMinimo: 5 })).toBeFalse();
  });

  it('el esquema compartido rechaza datos inválidos', () => {
    const esValido = (cambios: object) =>
      productoSchema.safeParse({ ...ENTRADA, ...cambios }).success;
    expect(esValido({})).toBeTrue();
    expect(esValido({ sku: 'med-1' })).toBeFalse();
    expect(esValido({ costoCompra: 0 })).toBeFalse();
    expect(esValido({ precioVenta: 4.5 })).toBeFalse();
    expect(esValido({ fechaVencimiento: null })).toBeFalse();
  });
});
