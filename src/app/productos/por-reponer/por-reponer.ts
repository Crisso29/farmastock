import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Producto } from '@compartido/producto';
import { NivelStock } from '../../core/nivel-stock';

/** Estante con las cajas que llegaron al mínimo, cada una con su acción directa. */
@Component({
  selector: 'app-por-reponer',
  imports: [MatIconModule, RouterLink, NivelStock],
  templateUrl: './por-reponer.html',
  styleUrl: './por-reponer.scss',
})
export class PorReponer {
  readonly productos = input.required<Producto[]>();
}
