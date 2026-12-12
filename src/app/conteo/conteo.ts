import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { Producto } from '@compartido/producto';
import { concatMap, finalize, from, switchMap } from 'rxjs';
import { ErrorApi } from '../core/api';
import { NotificadorService } from '../core/notificador.service';
import { SesionService } from '../core/sesion.service';
import { ColaOfflineService } from '../movimientos/cola-offline.service';
import { ProductosService } from '../productos/productos.service';
import { LineaConteo, agregarEscaneo, calcularAjustes, describirDiferencia, diferencia } from './conteo.reglas';

@Component({
  selector: 'app-conteo',
  imports: [ReactiveFormsModule, MatButtonModule, MatTableModule],
  templateUrl: './conteo.html',
  styleUrl: './conteo.scss',
})
export class Conteo {
  private readonly productosService = inject(ProductosService);
  private readonly cola = inject(ColaOfflineService);
  private readonly notificador = inject(NotificadorService);
  private catalogo: Producto[] = [];

  readonly esAdmin = inject(SesionService).esAdmin;
  readonly columnas = ['producto', 'contado', 'sistema', 'diferencia'];
  readonly diferencia = diferencia;
  readonly describirDiferencia = describirDiferencia;
  readonly codigo = new FormControl('', { nonNullable: true });
  readonly lineas = signal<LineaConteo[]>([]);
  readonly guardando = signal(false);
  /** Con movimientos sin enviar, el stock del servidor aún no es definitivo. */
  readonly puedeAprobar = computed(
    () => this.lineas().length > 0 && !this.guardando() && !this.cola.pendientes().length,
  );

  constructor() {
    this.cargarCatalogo();
  }

  /** Un lector de códigos escribe el código y pulsa Enter, igual que el teclado. */
  escanear(): void {
    const codigo = this.codigo.value.trim();
    this.codigo.reset();
    if (!codigo) return;
    const producto = this.catalogo.find((p) => p.codigoBarras === codigo || p.sku === codigo);
    if (!producto) {
      this.notificador.error(`No existe un producto con el código ${codigo}`);
      return;
    }
    this.lineas.update((lineas) => agregarEscaneo(lineas, producto));
  }

  /** Corrige el stock con movimientos de kardex, usando el stock vigente del servidor. */
  aprobarAjustes(): void {
    this.guardando.set(true);
    this.productosService
      .buscarProductos()
      .pipe(
        switchMap((catalogo) => from(calcularAjustes(this.lineas(), catalogo))),
        concatMap((ajuste) => this.cola.registrar(ajuste)),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        error: (error: ErrorApi) => this.notificador.error(error.message),
        complete: () => {
          this.notificador.exito('Conteo cerrado: el stock quedó ajustado');
          this.lineas.set([]);
          this.cargarCatalogo();
        },
      });
  }

  private cargarCatalogo(): void {
    this.productosService.buscarProductos().subscribe({
      next: (productos) => (this.catalogo = productos),
      error: (error: ErrorApi) => this.notificador.error(error.message),
    });
  }
}
