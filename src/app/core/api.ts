import { HttpErrorResponse } from '@angular/common/http';
import { InjectionToken } from '@angular/core';
import { Observable, throwError } from 'rxjs';

export const API_URL = new InjectionToken<string>('URL de la API', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});

/** Error con un mensaje listo para mostrar al usuario. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
  ) {
    super(mensaje);
  }

  get sinConexion(): boolean {
    return this.estado === 0;
  }
}

const MENSAJES: Record<number, string> = {
  0: 'No hay conexión con el servidor',
  404: 'El recurso solicitado no existe',
  500: 'Error interno del servidor. Intente nuevamente',
};

/** Para usar con catchError: traduce cualquier fallo HTTP a un ErrorApi controlado. */
export function manejarError(error: HttpErrorResponse): Observable<never> {
  const mensaje = error.error?.mensaje ?? MENSAJES[error.status] ?? 'Ocurrió un error inesperado';
  return throwError(() => new ErrorApi(mensaje, error.status));
}
