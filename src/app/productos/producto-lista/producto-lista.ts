import { CurrencyPipe, DatePipe } from '@angular/common';
import { AfterViewInit, Component, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { CATEGORIAS, Producto, esStockCritico } from '@compartido/producto';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  filter,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { ErrorApi } from '../../core/api';
import { ConfirmacionService } from '../../core/confirmacion.service';
import { NivelStock } from '../../core/nivel-stock';
import { NotificadorService } from '../../core/notificador.service';
import { SesionService } from '../../core/sesion.service';
import { PorReponer } from '../por-reponer/por-reponer';
import { ProductoDialogo } from '../producto-dialogo/producto-dialogo';
import { ProductosService } from '../productos.service';

@Component({
  selector: 'app-producto-lista',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTableModule,
    MatTooltipModule,
    NivelStock,
    PorReponer,
  ],
  templateUrl: './producto-lista.html',
  styleUrl: './producto-lista.scss',
})
export class ProductoLista implements AfterViewInit {
  private readonly productos = inject(ProductosService);
  private readonly dialog = inject(MatDialog);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificador = inject(NotificadorService);
  private readonly paginador = viewChild.required(MatPaginator);
  private readonly recargar$ = new BehaviorSubject<void>(undefined);

  readonly esAdmin = inject(SesionService).esAdmin;
  readonly categorias = CATEGORIAS;
  readonly columnas = ['producto', 'categoria', 'stock', 'vence', 'precio', 'acciones'];
  readonly esStockCritico = esStockCritico;

  readonly termino = new FormControl('', { nonNullable: true });
  readonly categoria = new FormControl('', { nonNullable: true });
  readonly soloCriticos = new FormControl(false, { nonNullable: true });

  readonly cargando = signal(false);
  readonly porReponer = signal<Producto[]>([]);
  readonly tabla = new MatTableDataSource<Producto>([]);

  constructor() {
    const termino$ = this.termino.valueChanges.pipe(
      debounceTime(350), // Espera a que el usuario deje de escribir.
      startWith(''),
      distinctUntilChanged(), // Evita repetir la misma búsqueda.
    );

    combineLatest([
      termino$,
      this.categoria.valueChanges.pipe(startWith('')),
      this.soloCriticos.valueChanges.pipe(startWith(false)),
      this.recargar$,
    ])
      .pipe(
        tap(() => this.cargando.set(true)),
        // switchMap cancela la petición anterior si cambia algún filtro.
        switchMap(([termino, categoria, soloCriticos]) =>
          this.productos.buscarProductos(termino, categoria, soloCriticos).pipe(
            // Se captura aquí dentro para que un error no detenga el buscador.
            catchError((error: ErrorApi) => {
              this.notificador.error(error.message);
              return of([]);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((productos) => {
        this.tabla.data = productos;
        this.cargando.set(false);
      });

    // El estante no depende de los filtros: solo cambia cuando cambia el catálogo.
    this.recargar$
      .pipe(
        switchMap(() =>
          this.productos.buscarProductos('', '', true).pipe(catchError(() => of([]))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((criticos) => this.porReponer.set(criticos));
  }

  ngAfterViewInit(): void {
    this.tabla.paginator = this.paginador();
  }

  limpiarFiltros(): void {
    this.termino.reset();
    this.categoria.reset();
    this.soloCriticos.reset();
  }

  /** Abre el mismo modal para crear (sin producto) o editar (con producto). */
  abrirFormulario(producto?: Producto): void {
    this.dialog
      .open(ProductoDialogo, { data: producto, width: '800px', maxWidth: '95vw' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((guardado: Producto) => {
        this.notificador.exito(`"${guardado.nombre}" se guardó correctamente`);
        this.recargar$.next();
      });
  }

  eliminar(producto: Producto): void {
    this.confirmacion
      .pedir({
        titulo: '¿Eliminar producto?',
        mensaje: `"${producto.nombre}" saldrá del catálogo. Su historial de kardex se conserva.`,
        accion: 'Eliminar',
      })
      .pipe(switchMap(() => this.productos.eliminarProducto(producto.id)))
      .subscribe({
        next: () => {
          this.notificador.exito(`"${producto.nombre}" se eliminó del catálogo`);
          this.recargar$.next();
        },
        error: (error: ErrorApi) => this.notificador.error(error.message),
      });
  }
}
