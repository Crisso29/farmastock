import { DatePipe, LowerCasePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import {
  Movimiento,
  TIPOS_MOVIMIENTO,
  TipoMovimiento,
  movimientoSchema,
} from '@compartido/movimiento';
import { Producto, esStockCritico } from '@compartido/producto';
import { switchMap } from 'rxjs';
import { ErrorApi } from '../../core/api';
import { ConfirmacionService } from '../../core/confirmacion.service';
import { NivelStock } from '../../core/nivel-stock';
import { NotificadorService } from '../../core/notificador.service';
import { SesionService } from '../../core/sesion.service';
import { mensajeDeError, reglaZod } from '../../core/validadores';
import { ProductosService } from '../../productos/productos.service';
import { ColaOfflineService } from '../cola-offline.service';
import { MovimientosService } from '../movimientos.service';
import { conSaldo } from './kardex.reglas';

const reglas = movimientoSchema.shape;

@Component({
  selector: 'app-kardex',
  imports: [
    DatePipe,
    LowerCasePipe,
    TitleCasePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    NivelStock,
  ],
  templateUrl: './kardex.html',
  styleUrl: './kardex.scss',
})
export class Kardex {
  private readonly productosService = inject(ProductosService);
  private readonly movimientosService = inject(MovimientosService);
  private readonly cola = inject(ColaOfflineService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificador = inject(NotificadorService);
  private readonly formulario = viewChild.required(FormGroupDirective);

  readonly esAdmin = inject(SesionService).esAdmin;
  readonly tipos = TIPOS_MOVIMIENTO;
  readonly columnas = ['fecha', 'motivo', 'entrada', 'salida', 'saldo', 'acciones'];
  readonly mensajeDeError = mensajeDeError;
  readonly esStockCritico = esStockCritico;

  /** Llega en la URL (?producto=101) desde el catálogo. */
  readonly producto = input<string>();
  readonly productos = signal<Producto[]>([]);
  readonly movimientos = signal<Movimiento[]>([]);
  readonly filas = computed(() => conSaldo(this.movimientos()));
  readonly elegido = linkedSignal(() => this.producto());
  /** Si nadie eligió un producto, se muestra el primero del catálogo. */
  readonly productoId = computed(() => this.elegido() ?? this.productos()[0]?.id ?? '');
  readonly seleccionado = computed(() => this.productos().find((p) => p.id === this.productoId()));
  private readonly revertidos = computed(() => new Set(this.movimientos().map((m) => m.revierteA)));

  readonly form = inject(NonNullableFormBuilder).group({
    tipo: ['ENTRADA' as TipoMovimiento],
    cantidad: [null as number | null, reglaZod(reglas.cantidad)],
    motivo: ['', reglaZod(reglas.motivo)],
  });

  constructor() {
    // Recarga al elegir otro producto y cada vez que cambia la cola offline.
    effect(() => {
      this.cola.pendientes();
      this.cargar(this.productoId());
    });
  }

  registrar(): void {
    if (this.form.invalid) return;
    const movimiento = movimientoSchema.parse({
      ...this.form.getRawValue(),
      productoId: this.productoId(),
    });
    this.cola.registrar(movimiento).subscribe({
      next: (guardado) => {
        this.formulario().resetForm();
        this.notificador.exito(
          guardado ? 'Movimiento registrado' : 'Sin conexión: el movimiento quedó en cola',
        );
        if (guardado) this.cargar(this.productoId());
      },
      error: (error: ErrorApi) => this.notificador.error(error.message),
    });
  }

  revertir(movimiento: Movimiento): void {
    this.confirmacion
      .pedir({
        titulo: '¿Revertir movimiento?',
        mensaje: 'Se creará un ajuste inverso. El registro original se conserva para auditoría.',
        accion: 'Revertir',
      })
      .pipe(switchMap(() => this.movimientosService.revertir(movimiento.id)))
      .subscribe({
        next: () => this.cargar(this.productoId()),
        error: (error: ErrorApi) => this.notificador.error(error.message),
      });
  }

  esReversible(movimiento: Movimiento): boolean {
    return this.esAdmin() && !movimiento.revierteA && !this.revertidos().has(movimiento.id);
  }

  /** Sin conexión conserva en pantalla los últimos datos cargados. */
  private cargar(productoId: string): void {
    const error = (e: ErrorApi) => !e.sinConexion && this.notificador.error(e.message);
    this.productosService
      .buscarProductos()
      .subscribe({ next: (productos) => this.productos.set(productos), error });
    if (!productoId) return;
    this.movimientosService
      .listar(productoId)
      .subscribe({ next: (movimientos) => this.movimientos.set(movimientos), error });
  }
}
