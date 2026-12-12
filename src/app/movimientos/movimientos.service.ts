import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Movimiento, MovimientoEntrada } from '@compartido/movimiento';
import { Observable, catchError } from 'rxjs';
import { API_URL, manejarError } from '../core/api';

@Injectable({ providedIn: 'root' })
export class MovimientosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/movimientos`;

  /** Del más reciente al más antiguo. */
  listar(productoId: string): Observable<Movimiento[]> {
    const params = { productoId, _sort: 'fecha', _order: 'desc' };
    return this.http.get<Movimiento[]>(this.url, { params }).pipe(catchError(manejarError));
  }

  registrar(movimiento: MovimientoEntrada): Observable<Movimiento> {
    return this.http.post<Movimiento>(this.url, movimiento).pipe(catchError(manejarError));
  }

  revertir(id: string): Observable<Movimiento> {
    return this.http
      .post<Movimiento>(`${this.url}/${id}/reversion`, {})
      .pipe(catchError(manejarError));
  }
}
