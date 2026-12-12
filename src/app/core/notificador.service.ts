import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Fachada de los avisos: el resto de la app no depende de Material para notificar. */
@Injectable({ providedIn: 'root' })
export class NotificadorService {
  private readonly snackBar = inject(MatSnackBar);

  exito(mensaje: string): void {
    this.snackBar.open(mensaje, 'OK', { duration: 3000 });
  }

  error(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', { duration: 7000 });
  }
}
