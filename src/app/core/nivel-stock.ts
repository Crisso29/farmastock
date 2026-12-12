import { Component, computed, input } from '@angular/core';
import { esStockCritico } from '@compartido/producto';

const PASTILLAS = 10;

/** Cinco pastillas equivalen al mínimo: si se llenan más de cinco, el stock es normal. */
export const pastillasLlenas = (stockActual: number, stockMinimo: number): number =>
  Math.min(PASTILLAS, Math.ceil((stockActual / stockMinimo) * (PASTILLAS / 2)));

/** Medidor en forma de blíster. La marca central es el stock mínimo. */
@Component({
  selector: 'app-nivel-stock',
  host: {
    role: 'img',
    '[class.critico]': 'critico()',
    '[attr.aria-label]': '"Stock " + stock() + ", mínimo " + minimo()',
  },
  template: `
    @for (pastilla of pastillas; track pastilla) {
      <i [class.llena]="pastilla <= llenas()"></i>
    }
  `,
  styles: `
    :host {
      --relleno: var(--normal);
      display: inline-flex;
      gap: 3px;
      padding: 4px 5px;
      border-radius: 6px;
      background: #e9ebf2;
    }
    :host(.critico) {
      --relleno: var(--mertiolate);
    }
    i {
      position: relative;
      width: 7px;
      height: 14px;
      border-radius: 99px;
      background: #fff;
      box-shadow: inset 0 0 0 1px #c9cede;
      transition: background-color 0.3s;
    }
    .llena {
      background: var(--relleno);
      box-shadow: none;
    }
    i:nth-child(5) {
      margin-right: 7px;
    }
    i:nth-child(5)::after {
      content: '';
      position: absolute;
      inset: -4px auto -4px 11px;
      width: 2px;
      background: var(--tinta);
    }
  `,
})
export class NivelStock {
  readonly stock = input.required<number>();
  readonly minimo = input.required<number>();

  readonly pastillas = Array.from({ length: PASTILLAS }, (_, i) => i + 1);
  readonly llenas = computed(() => pastillasLlenas(this.stock(), this.minimo()));
  readonly critico = computed(() =>
    esStockCritico({ stockActual: this.stock(), stockMinimo: this.minimo() }),
  );
}
