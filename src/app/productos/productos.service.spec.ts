import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Producto } from '@compartido/producto';
import { ENTRADA, PRODUCTO } from '../../pruebas/datos';
import { ErrorApi } from '../core/api';
import { ProductosService } from './productos.service';

const URL = 'http://localhost:3000/productos';

describe('ProductosService', () => {
  let servicio: ProductosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(ProductosService);
    http = TestBed.inject(HttpTestingController);
  });

  // Falla si alguna prueba dejó peticiones sin atender.
  afterEach(() => http.verify());

  describe('buscarProductos', () => {
    it('hace un único GET con los filtros como query params', () => {
      let resultado: Producto[] = [];
      servicio
        .buscarProductos('para', 'Analgésicos', true)
        .subscribe((productos) => (resultado = productos));

      const peticion = http.expectOne((req) => req.url === URL);
      expect(peticion.request.method).toBe('GET');
      expect(peticion.request.params.get('termino')).toBe('para');
      expect(peticion.request.params.get('categoria')).toBe('Analgésicos');
      expect(peticion.request.params.get('soloCriticos')).toBe('true');

      peticion.flush([PRODUCTO]);
      expect(resultado).toEqual([PRODUCTO]);
    });

    it('omite los filtros vacíos', () => {
      servicio.buscarProductos('  ', '', false).subscribe();

      const peticion = http.expectOne((req) => req.url === URL);
      expect(peticion.request.params.keys()).toEqual(['activo']);
      peticion.flush([]);
    });
  });

  describe('verificarSku', () => {
    const casos = [
      { nombre: 'true si el SKU ya existe', respuesta: [PRODUCTO], esperado: true },
      { nombre: 'false si el SKU está disponible', respuesta: [], esperado: false },
    ];

    casos.forEach(({ nombre, respuesta, esperado }) => {
      it(`emite ${nombre}`, () => {
        let existe: boolean | undefined;
        servicio.verificarSku('MED-4821').subscribe((valor) => (existe = valor));

        http.expectOne(`${URL}?sku=MED-4821`).flush(respuesta);
        expect(existe).toBe(esperado);
      });
    });
  });

  describe('crearProducto', () => {
    const crearConFallo = (estado: number, cuerpo: object | null): ErrorApi | undefined => {
      let error: ErrorApi | undefined;
      servicio.crearProducto(ENTRADA).subscribe({ error: (e) => (error = e) });

      const peticion = http.expectOne(URL);
      expect(peticion.request.method).toBe('POST');
      peticion.flush(cuerpo, { status: estado, statusText: 'Error' });
      return error;
    };

    it('envía los datos del producto y emite el guardado', () => {
      let guardado: Producto | undefined;
      servicio.crearProducto(ENTRADA).subscribe((producto) => (guardado = producto));

      const peticion = http.expectOne(URL);
      expect(peticion.request.body).toEqual(ENTRADA);
      peticion.flush(PRODUCTO);
      expect(guardado).toEqual(PRODUCTO);
    });

    it('ante un error 500 emite un mensaje controlado', () => {
      const error = crearConFallo(500, null);
      expect(error).toBeInstanceOf(ErrorApi);
      expect(error?.message).toBe('Error interno del servidor. Intente nuevamente');
    });

    it('ante un error 404 emite un mensaje controlado', () => {
      expect(crearConFallo(404, null)?.message).toBe('El recurso solicitado no existe');
    });

    it('muestra el mensaje de negocio que envía la API', () => {
      const error = crearConFallo(409, { mensaje: 'El SKU MED-4821 ya existe' });
      expect(error?.message).toBe('El SKU MED-4821 ya existe');
    });
  });

  it('actualizarProducto envía un PUT al producto indicado', () => {
    servicio.actualizarProducto('101', ENTRADA).subscribe();

    const peticion = http.expectOne(`${URL}/101`);
    expect(peticion.request.method).toBe('PUT');
    peticion.flush(PRODUCTO);
  });
});
