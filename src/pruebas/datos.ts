import { Producto, ProductoEntrada } from '@compartido/producto';

/** Datos de ejemplo reutilizados por las pruebas. */
export const ENTRADA: ProductoEntrada = {
  sku: 'MED-4821',
  codigoBarras: '7750123400101',
  nombre: 'Paracetamol 500mg Caja x 20',
  categoria: 'Analgésicos',
  costoCompra: 4.5,
  precioVenta: 8,
  stockMinimo: 20,
  esPerecedero: true,
  fechaVencimiento: '2027-08-15',
};

export const PRODUCTO: Producto = { ...ENTRADA, id: '101', stockActual: 12, activo: true };
