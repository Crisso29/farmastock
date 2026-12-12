import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Producto, ProductoEntrada } from '@compartido/producto';
import { Observable, catchError, map } from 'rxjs';
import { API_URL, manejarError } from '../core/api';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/productos`;

  /** Solo envía los filtros que tienen valor. */
  buscarProductos(termino = '', categoria = '', soloCriticos = false): Observable<Producto[]> {
    let params = new HttpParams().set('activo', true);
    if (termino.trim()) params = params.set('termino', termino.trim());
    if (categoria) params = params.set('categoria', categoria);
    if (soloCriticos) params = params.set('soloCriticos', true);
    return this.http.get<Producto[]>(this.url, { params }).pipe(catchError(manejarError));
  }

  /** Emite true si el SKU ya existe (incluye productos descontinuados). */
  verificarSku(sku: string): Observable<boolean> {
    return this.existe({ sku });
  }

  verificarCodigoBarras(codigoBarras: string): Observable<boolean> {
    return this.existe({ codigoBarras });
  }

  crearProducto(data: ProductoEntrada): Observable<Producto> {
    return this.http.post<Producto>(this.url, data).pipe(catchError(manejarError));
  }

  actualizarProducto(id: string, data: ProductoEntrada): Observable<Producto> {
    return this.http.put<Producto>(`${this.url}/${id}`, data).pipe(catchError(manejarError));
  }

  eliminarProducto(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(catchError(manejarError));
  }

  private existe(params: Record<string, string>): Observable<boolean> {
    return this.http.get<Producto[]>(this.url, { params }).pipe(
      map((encontrados) => encontrados.length > 0),
      catchError(manejarError),
    );
  }
}
