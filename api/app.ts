import jsonServer from 'json-server';
import { ErrorNegocio, manejarErrores } from './errores';
import { rutasMovimientos } from './movimientos.rutas';
import { rutasProductos } from './productos.rutas';
import { Repositorio, type Datos } from './repositorio';

/** Crea la API. Recibe la ruta de db.json o, en las pruebas, datos en memoria. */
export function crearApi(origen: string | Datos) {
  const api = jsonServer.create();
  const jsonRouter = jsonServer.router<Datos>(origen as Datos);
  const repo = new Repositorio(jsonRouter.db);

  api.use(jsonServer.defaults({ logger: typeof origen === 'string' }));
  api.use(jsonServer.bodyParser);
  api.use('/productos', rutasProductos(repo));
  api.use('/movimientos', rutasMovimientos(repo));

  // JSON Server resuelve el resto de lecturas; ninguna escritura escapa a las reglas.
  api.use((req, _res, next) => {
    if (req.method !== 'GET') {
      throw new ErrorNegocio(405, 'Operación no permitida: los registros son inmutables');
    }
    next();
  });
  api.use(jsonRouter);
  api.use(manejarErrores);
  return api;
}
