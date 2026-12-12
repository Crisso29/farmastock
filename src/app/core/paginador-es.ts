import { Injectable } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

@Injectable()
export class PaginadorEs extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Filas por página:';
  override nextPageLabel = 'Página siguiente';
  override previousPageLabel = 'Página anterior';

  override getRangeLabel = (pagina: number, filas: number, total: number): string => {
    const inicio = total === 0 ? 0 : pagina * filas + 1;
    return `${inicio} – ${Math.min((pagina + 1) * filas, total)} de ${total}`;
  };
}
