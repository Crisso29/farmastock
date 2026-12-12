import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MovimientoEntrada } from '@compartido/movimiento';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  concatMap,
  exhaustMap,
  fromEvent,
  merge,
  of,
  throwError,
  timer,
} from 'rxjs';
import { ErrorApi } from '../core/api';
import { NotificadorService } from '../core/notificador.service';
import { MovimientosService } from './movimientos.service';

const CLAVE = 'farmastock.movimientos-pendientes';
const REINTENTO_MS = 10_000;

/** Registra movimientos; sin conexión los guarda y los envía luego en orden FIFO. */
@Injectable({ providedIn: 'root' })
export class ColaOfflineService {
  private readonly api = inject(MovimientosService);
  private readonly notificador = inject(NotificadorService);
  private readonly sincronizar$ = new Subject<void>();

  readonly pendientes = signal<MovimientoEntrada[]>(
    JSON.parse(localStorage.getItem(CLAVE) ?? '[]'),
  );

  constructor() {
    // El temporizador cubre el caso en que cae el servidor pero no la red del equipo.
    merge(this.sincronizar$, fromEvent(window, 'online'), timer(0, REINTENTO_MS))
      .pipe(
        // exhaustMap ignora nuevos avisos mientras ya se está sincronizando.
        exhaustMap(() => this.enviarEnOrden().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  /** Emite el movimiento guardado, o null si quedó en la cola. */
  registrar(movimiento: MovimientoEntrada): Observable<unknown> {
    // Si ya hay cola, el nuevo espera su turno para respetar el orden cronológico.
    if (this.pendientes().length > 0) return this.encolar(movimiento);

    return this.api
      .registrar(movimiento)
      .pipe(
        catchError((error: ErrorApi) =>
          error.sinConexion ? this.encolar(movimiento) : throwError(() => error),
        ),
      );
  }

  sincronizar(): void {
    this.sincronizar$.next();
  }

  /** Envía el primero y, al terminar, continúa con el siguiente hasta vaciar la cola. */
  private enviarEnOrden(): Observable<unknown> {
    const [primero] = this.pendientes();
    if (!primero) return EMPTY;

    return this.api.registrar(primero).pipe(
      catchError((error: ErrorApi) => {
        if (error.sinConexion) return throwError(() => error); // Se reintenta después.
        this.notificador.error(
          `Movimiento rechazado (${primero.motivo}): ${error.message}. Revise el inventario físico.`,
        );
        return of(null);
      }),
      concatMap(() => {
        this.guardar(this.pendientes().slice(1));
        return this.enviarEnOrden();
      }),
    );
  }

  private encolar(movimiento: MovimientoEntrada): Observable<null> {
    this.guardar([...this.pendientes(), movimiento]);
    return of(null);
  }

  private guardar(movimientos: MovimientoEntrada[]): void {
    this.pendientes.set(movimientos);
    localStorage.setItem(CLAVE, JSON.stringify(movimientos));
  }
}
