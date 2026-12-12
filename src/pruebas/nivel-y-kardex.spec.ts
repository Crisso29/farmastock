import { Movimiento } from '@compartido/movimiento';
import { pastillasLlenas } from '../app/core/nivel-stock';
import { conSaldo } from '../app/movimientos/kardex/kardex.reglas';

describe('Medidor de stock en blíster', () => {
  it('solo pasa la marca central cuando el stock supera el mínimo', () => {
    expect(pastillasLlenas(0, 20)).toBe(0);
    expect(pastillasLlenas(12, 20)).toBe(3);
    expect(pastillasLlenas(20, 20)).toBe(5);
    expect(pastillasLlenas(21, 20)).toBe(6);
    expect(pastillasLlenas(500, 20)).toBe(10);
  });
});

describe('Saldo del kardex', () => {
  it('calcula el stock que quedó después de cada movimiento', () => {
    const base = { productoId: '101', motivo: 'Prueba', fecha: '' };
    const movimientos: Movimiento[] = [
      { ...base, id: '3', tipo: 'MERMA', cantidad: 2 },
      { ...base, id: '2', tipo: 'SALIDA', cantidad: 3 },
      { ...base, id: '1', tipo: 'ENTRADA', cantidad: 10 },
    ];
    const filas = conSaldo(movimientos);
    expect(filas.map((f) => f.saldo)).toEqual([5, 7, 10]);
    expect(filas.map((f) => f.cambio)).toEqual([-2, -3, 10]);
  });
});
