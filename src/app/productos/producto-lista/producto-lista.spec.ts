import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Producto } from '@compartido/producto';
import { Subject, of, throwError } from 'rxjs';
import { PRODUCTO } from '../../../pruebas/datos';
import { ErrorApi } from '../../core/api';
import { NotificadorService } from '../../core/notificador.service';
import { ProductosService } from '../productos.service';
import { ProductoLista } from './producto-lista';

describe('ProductoLista', () => {
  let fixture: ComponentFixture<ProductoLista>;
  let servicio: jasmine.SpyObj<ProductosService>;
  let notificador: jasmine.SpyObj<NotificadorService>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj('ProductosService', ['buscarProductos']);
    servicio.buscarProductos.and.returnValue(of([PRODUCTO]));
    notificador = jasmine.createSpyObj('NotificadorService', ['exito', 'error']);
    TestBed.configureTestingModule({
      imports: [ProductoLista],
      providers: [
        provideRouter([]),
        { provide: ProductosService, useValue: servicio },
        { provide: NotificadorService, useValue: notificador },
      ],
    });
    fixture = TestBed.createComponent(ProductoLista);
    fixture.detectChanges();
    servicio.buscarProductos.calls.reset();
  });

  it('espera 350 ms y busca una sola vez con el texto final', fakeAsync(() => {
    const { termino } = fixture.componentInstance;
    termino.setValue('p');
    tick(200);
    termino.setValue('para');
    tick(349);
    expect(servicio.buscarProductos).not.toHaveBeenCalled();
    tick(1);
    expect(servicio.buscarProductos).toHaveBeenCalledOnceWith('para', '', false);
  }));

  it('cancela la petición anterior cuando cambia un filtro', () => {
    const lenta = new Subject<Producto[]>();
    servicio.buscarProductos.and.returnValues(lenta, of([]));
    fixture.componentInstance.categoria.setValue('Higiene');
    expect(lenta.observed).toBeTrue();

    fixture.componentInstance.soloCriticos.setValue(true);
    expect(lenta.observed).toBeFalse();
  });

  it('sigue buscando después de un error', () => {
    const fallo = throwError(() => new ErrorApi('Sin servidor', 500));
    servicio.buscarProductos.and.returnValues(fallo, of([PRODUCTO]));

    fixture.componentInstance.categoria.setValue('Higiene');
    expect(notificador.error).toHaveBeenCalledOnceWith('Sin servidor');

    fixture.componentInstance.categoria.setValue('');
    expect(fixture.componentInstance.tabla.data).toEqual([PRODUCTO]);
  });

  it('marca en rojo el producto con stock crítico', () => {
    const badge = fixture.nativeElement.querySelector('.badge');
    expect(badge.classList).toContain('critico');
  });
});
