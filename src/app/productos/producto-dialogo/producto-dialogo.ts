import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { CATEGORIAS, Producto, productoSchema } from '@compartido/producto';
import { filter, merge } from 'rxjs';
import { ErrorApi } from '../../core/api';
import { ConfirmacionService } from '../../core/confirmacion.service';
import { NotificadorService } from '../../core/notificador.service';
import {
  codigoDisponible,
  mensajeDeError,
  precioRentable,
  reglaZod,
} from '../../core/validadores';
import { ProductosService } from '../productos.service';

const reglas = productoSchema.shape;

@Component({
  selector: 'app-producto-dialogo',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  templateUrl: './producto-dialogo.html',
  styleUrl: './producto-dialogo.scss',
})
export class ProductoDialogo {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly servicio = inject(ProductosService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificador = inject(NotificadorService);
  private readonly dialogRef = inject(MatDialogRef<ProductoDialogo, Producto>);

  /** Sin producto: modo creación. Con producto: modo edición. */
  readonly producto = inject<Producto | null>(MAT_DIALOG_DATA);
  readonly categorias = CATEGORIAS;
  readonly mensajeDeError = mensajeDeError;
  readonly guardando = signal(false);

  readonly form = this.fb.group(
    {
      sku: ['', reglaZod(reglas.sku), codigoDisponible((v) => this.servicio.verificarSku(v))],
      codigoBarras: [
        '',
        reglaZod(reglas.codigoBarras),
        codigoDisponible(
          (v) => this.servicio.verificarCodigoBarras(v),
          this.producto?.codigoBarras,
        ),
      ],
      nombre: ['', reglaZod(reglas.nombre)],
      categoria: ['', reglaZod(reglas.categoria)],
      costoCompra: [null as number | null, reglaZod(reglas.costoCompra)],
      precioVenta: [null as number | null, reglaZod(reglas.precioVenta)],
      stockMinimo: [null as number | null, reglaZod(reglas.stockMinimo)],
      esPerecedero: [false],
      fechaVencimiento: [{ value: null as string | null, disabled: true }],
    },
    { validators: precioRentable },
  );

  constructor() {
    this.form.controls.esPerecedero.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((esPerecedero) => this.alternarVencimiento(esPerecedero));

    if (this.producto) {
      this.form.patchValue(this.producto);
      this.form.controls.sku.disable(); // Regla de negocio: el SKU no se edita.
    }

    // Clic fuera o Escape pasan por el cierre controlado.
    this.dialogRef.disableClose = true;
    merge(
      this.dialogRef.backdropClick(),
      this.dialogRef.keydownEvents().pipe(filter((e) => e.key === 'Escape')),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.intentarCerrar());
  }

  guardar(): void {
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }
    // Mismo esquema que usa la API: valida todo antes de enviar.
    const datos = productoSchema.parse(this.form.getRawValue());
    const peticion = this.producto
      ? this.servicio.actualizarProducto(this.producto.id, datos)
      : this.servicio.crearProducto(datos);

    this.guardando.set(true);
    peticion.subscribe({
      next: (guardado) => this.dialogRef.close(guardado),
      error: (error: ErrorApi) => {
        this.guardando.set(false);
        this.notificador.error(error.message);
      },
    });
  }

  intentarCerrar(): void {
    if (!this.form.dirty) {
      this.dialogRef.close();
      return;
    }
    this.confirmacion
      .pedir({
        titulo: '¿Descartar los cambios?',
        mensaje: 'Hay datos sin guardar que se perderán al cerrar.',
        accion: 'Descartar',
      })
      .subscribe(() => this.dialogRef.close());
  }

  /** Validación condicional: la fecha solo existe y es obligatoria si es perecedero. */
  private alternarVencimiento(esPerecedero: boolean): void {
    const fecha = this.form.controls.fechaVencimiento;
    if (esPerecedero) {
      fecha.setValidators(Validators.required);
      fecha.enable();
    } else {
      fecha.clearValidators();
      fecha.reset();
      fecha.disable();
    }
    fecha.updateValueAndValidity();
  }
}
