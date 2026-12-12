import { Routes } from '@angular/router';

/** Cada pantalla se descarga solo cuando se visita (lazy loading). */
export const routes: Routes = [
  {
    path: 'productos',
    title: 'Catálogo | FarmaStock',
    loadComponent: () =>
      import('./productos/producto-lista/producto-lista').then((m) => m.ProductoLista),
  },
  {
    path: 'kardex',
    title: 'Kardex | FarmaStock',
    loadComponent: () => import('./movimientos/kardex/kardex').then((m) => m.Kardex),
  },
  {
    path: 'conteo',
    title: 'Conteo | FarmaStock',
    loadComponent: () => import('./conteo/conteo').then((m) => m.Conteo),
  },
  { path: '**', redirectTo: 'productos' },
];
