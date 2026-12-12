import { crearApi } from './app';

const puerto = Number(process.env['PORT'] ?? 3000);
const archivo = process.env['DB_FILE'] ?? 'api/db.json';

crearApi(archivo).listen(puerto, () => {
  console.log(`API FarmaStock en http://localhost:${puerto}`);
});
