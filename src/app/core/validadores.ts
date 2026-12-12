import { AbstractControl, AsyncValidatorFn, ValidatorFn } from '@angular/forms';
import { esPrecioRentable } from '@compartido/producto';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';
import type { ZodType } from 'zod';

/** Patrón Adapter: convierte una regla Zod compartida en un validador de Angular. */
export const reglaZod =
  (regla: ZodType): ValidatorFn =>
  (control) => {
    const resultado = regla.safeParse(control.value);
    return resultado.success ? null : { regla: resultado.error.issues[0].message };
  };

/** Validación cruzada del grupo: el precio de venta debe superar al costo. */
export const precioRentable: ValidatorFn = (grupo) => {
  const { costoCompra, precioVenta } = grupo.value;
  if (costoCompra == null || precioVenta == null) return null;
  return esPrecioRentable(costoCompra, precioVenta) ? null : { precioNoRentable: true };
};

/**
 * Consulta a la API si el código ya existe. Angular cancela la validación anterior con cada
 * tecla, así que timer + switchMap equivale a debounceTime + switchMap.
 */
export const codigoDisponible =
  (existe: (codigo: string) => Observable<boolean>, codigoActual?: string): AsyncValidatorFn =>
  (control) => {
    if (control.value === codigoActual) return of(null);
    return timer(350).pipe(
      switchMap(() => existe(control.value)),
      map((duplicado) => (duplicado ? { regla: 'Este código ya está registrado' } : null)),
      catchError(() => of(null)), // Si falla la red, la API vuelve a validar al guardar.
    );
  };

export const mensajeDeError = (control: AbstractControl): string =>
  control.errors?.['regla'] ?? 'Este campo es obligatorio';
