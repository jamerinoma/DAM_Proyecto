import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve('web/dist');
const destination = resolve('desktop/renderer');
if (!existsSync(resolve(source, 'index.html'))) {
  console.error('No existe web/dist. Ejecuta npm run build.');
  process.exit(1);
}
rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });
cpSync(source, destination, { recursive: true });
console.log('Interfaz copiada a desktop/renderer.');
