import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Movimiento, MovimientoEntrada } from '@compartido/movimiento';
import { of, throwError } from 'rxjs';
import { ErrorApi } from '../core/api';
import { NotificadorService } from '../core/notificador.service';
import { ColaOfflineService } from './cola-offline.service';
import { MovimientosService } from './movimientos.service';

const movimiento = (motivo: string): MovimientoEntrada => ({
  productoId: '101',
  tipo: 'SALIDA',
  cantidad: 1,
  motivo,
});

describe('ColaOfflineService', () => {
  const sinRed = throwError(() => new ErrorApi('Sin conexión', 0));
  const guardado = of({} as Movimiento);
  let api: jasmine.SpyObj<MovimientosService>;
  let notificador: jasmine.SpyObj<NotificadorService>;
  let cola: ColaOfflineService;

  beforeEach(() => {
    localStorage.clear();
    api = jasmine.createSpyObj('MovimientosService', ['registrar']);
    notificador = jasmine.createSpyObj('NotificadorService', ['error']);
    TestBed.configureTestingModule({
      providers: [
        { provide: MovimientosService, useValue: api },
        { provide: NotificadorService, useValue: notificador },
      ],
    });
    cola = TestBed.inject(ColaOfflineService);

    api.registrar.and.returnValue(sinRed);
    ['primero', 'segundo', 'tercero'].forEach((m) => cola.registrar(movimiento(m)).subscribe());
    api.registrar.calls.reset();
  });

  afterEach(() => localStorage.clear());

  it('sin conexión guarda los movimientos en la cola', () => {
    expect(cola.pendientes().length).toBe(3);
  });

  it('al recuperar la conexión los envía en orden FIFO', () => {
    api.registrar.and.returnValue(guardado);
    cola.sincronizar();

    const enviados = api.registrar.calls.allArgs().map(([m]) => m.motivo);
    expect(enviados).toEqual(['primero', 'segundo', 'tercero']);
    expect(cola.pendientes()).toEqual([]);
  });

  it('si el servidor rechaza uno por stock, avisa y continúa con los demás', () => {
    const conflicto = throwError(() => new ErrorApi('Stock insuficiente', 409));
    api.registrar.and.returnValues(conflicto, guardado, guardado);
    cola.sincronizar();

    expect(notificador.error).toHaveBeenCalledTimes(1);
    expect(cola.pendientes()).toEqual([]);
  });

  it('reintenta sola aunque el navegador no avise que volvió la conexión', fakeAsync(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: MovimientosService, useValue: api },
        { provide: NotificadorService, useValue: notificador },
      ],
    });
    const nueva = TestBed.inject(ColaOfflineService); // Recupera la cola de localStorage.
    tick(0);
    expect(nueva.pendientes().length).toBe(3);

    api.registrar.and.returnValue(guardado);
    tick(10_000);
    expect(nueva.pendientes()).toEqual([]);
    TestBed.resetTestingModule(); // Detiene el temporizador.
  }));

  it('si la red falla otra vez, conserva lo pendiente', () => {
    api.registrar.and.returnValues(guardado, sinRed);
    cola.sincronizar();
    expect(cola.pendientes().map((m) => m.motivo)).toEqual(['segundo', 'tercero']);
  });
});
