import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';

export type Rol = 'ADMIN' | 'OPERADOR';

/** Rol activo. Es una simulación didáctica: no reemplaza un inicio de sesión real. */
@Injectable({ providedIn: 'root' })
export class SesionService {
  readonly rol = signal<Rol>('ADMIN');
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
}

/** Envía el rol en cada petición para que la API también valide los permisos. */
export const rolInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'X-Rol': inject(SesionService).rol() } }));
