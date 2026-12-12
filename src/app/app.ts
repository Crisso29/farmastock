import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionService } from './core/sesion.service';
import { ColaOfflineService } from './movimientos/cola-offline.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatIconModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly sesion = inject(SesionService);
  readonly cola = inject(ColaOfflineService);
  readonly enlaces = [
    { ruta: '/productos', texto: 'Catálogo', icono: 'medication' },
    { ruta: '/kardex', texto: 'Kardex', icono: 'receipt_long' },
    { ruta: '/conteo', texto: 'Conteo', icono: 'qr_code_scanner' },
  ];
}
