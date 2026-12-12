import { Component, Injectable, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Observable, filter, map } from 'rxjs';

interface Pregunta {
  titulo: string;
  mensaje: string;
  accion: string;
}

@Component({
  selector: 'app-confirmacion-dialogo',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ pregunta.titulo }}</h2>
    <mat-dialog-content>{{ pregunta.mensaje }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Cancelar</button>
      <button mat-flat-button [mat-dialog-close]="true">{{ pregunta.accion }}</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmacionDialogo {
  readonly pregunta = inject<Pregunta>(MAT_DIALOG_DATA);
}

@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  private readonly dialog = inject(MatDialog);

  /** Emite solo si el usuario acepta. */
  pedir(pregunta: Pregunta): Observable<void> {
    return this.dialog
      .open(ConfirmacionDialogo, { data: pregunta, width: '400px' })
      .afterClosed()
      .pipe(
        filter((acepta) => acepta === true),
        map(() => undefined),
      );
  }
}
