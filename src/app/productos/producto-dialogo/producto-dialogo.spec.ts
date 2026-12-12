import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Producto } from '@compartido/producto';
import { EMPTY, of } from 'rxjs';
import { ENTRADA, PRODUCTO } from '../../../pruebas/datos';
import { ConfirmacionService } from '../../core/confirmacion.service';
import { ProductosService } from '../productos.service';
import { ProductoDialogo } from './producto-dialogo';

describe('ProductoDialogo', () => {
  const servicio = jasmine.createSpyObj<ProductosService>('ProductosService', [
    'verificarSku',
    'verificarCodigoBarras',
    'crearProducto',
    'actualizarProducto',
  ]);
  const confirmacion = jasmine.createSpyObj<ConfirmacionService>('ConfirmacionService', ['pedir']);
  const dialogRef = jasmine.createSpyObj<MatDialogRef<ProductoDialogo>>('MatDialogRef', [
    'close',
    'backdropClick',
    'keydownEvents',
  ]);

  const crear = (producto: Producto | null = null): ProductoDialogo => {
    TestBed.configureTestingModule({
      imports: [ProductoDialogo],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: producto },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: ProductosService, useValue: servicio },
        { provide: ConfirmacionService, useValue: confirmacion },
      ],
    });
    const fixture = TestBed.createComponent(ProductoDialogo);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    dialogRef.close.calls.reset();
    dialogRef.backdropClick.and.returnValue(EMPTY);
    dialogRef.keydownEvents.and.returnValue(EMPTY);
    servicio.verificarSku.and.returnValue(of(false));
    servicio.verificarCodigoBarras.and.returnValue(of(false));
    confirmacion.pedir.and.returnValue(EMPTY);
  });

  it('en modo creación guarda y cierra devolviendo el producto', fakeAsync(() => {
    servicio.crearProducto.and.returnValue(of(PRODUCTO));
    const dialogo = crear();
    dialogo.form.patchValue(ENTRADA);
    tick(350);

    dialogo.guardar();
    expect(servicio.crearProducto).toHaveBeenCalledOnceWith(ENTRADA);
    expect(dialogRef.close).toHaveBeenCalledOnceWith(PRODUCTO);
  }));

  it('rechaza un SKU que ya existe', fakeAsync(() => {
    servicio.verificarSku.and.returnValue(of(true));
    const { sku } = crear().form.controls;
    sku.setValue('MED-4821');
    tick(350);
    expect(sku.errors).toEqual({ regla: 'Este código ya está registrado' });
  }));

  it('en modo edición precarga los datos y bloquea el SKU', () => {
    const { form } = crear(PRODUCTO);
    expect(form.controls.nombre.value).toBe(PRODUCTO.nombre);
    expect(form.controls.sku.disabled).toBeTrue();
    expect(form.valid).toBeTrue();
  });

  it('bloquea un precio de venta menor o igual al costo', () => {
    const { form } = crear(PRODUCTO);
    form.controls.precioVenta.setValue(4.5);
    expect(form.hasError('precioNoRentable')).toBeTrue();
  });

  it('exige la fecha solo si el producto es perecedero', () => {
    const { esPerecedero, fechaVencimiento } = crear().form.controls;
    expect(fechaVencimiento.disabled).toBeTrue();

    esPerecedero.setValue(true);
    expect(fechaVencimiento.hasError('required')).toBeTrue();

    fechaVencimiento.setValue('2027-01-01');
    esPerecedero.setValue(false);
    expect(fechaVencimiento.value).toBeNull();
    expect(fechaVencimiento.disabled).toBeTrue();
  });

  it('pide confirmación al cerrar solo si hay cambios', () => {
    const dialogo = crear(PRODUCTO);
    dialogo.form.markAsDirty();
    dialogo.intentarCerrar();
    expect(confirmacion.pedir).toHaveBeenCalled();
    expect(dialogRef.close).not.toHaveBeenCalled();

    dialogo.form.markAsPristine();
    dialogo.intentarCerrar();
    expect(dialogRef.close).toHaveBeenCalled();
  });
});
