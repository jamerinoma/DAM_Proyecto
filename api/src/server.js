import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import authRouter from './routes/auth.js';
import tasksRouter from './routes/tasks.js';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '../..');
loadEnv({ path: join(projectRoot, '.env'), override: false });

const PORT = Number(process.env.PORT) || 4000;
const mongoUri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;
if (!mongoUri || !jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('REEMPLAZAR')) {
  console.error('Faltan MONGODB_URI o JWT_SECRET válido. Revisa el archivo .env de la raíz.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '32kb' }));

const extraOrigins = (process.env.CORS_ORIGINS ?? '').split(',').map(x => x.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!origin) return next();
  let sameHost = false;
  try {
    const parsed = new URL(origin);
    sameHost = parsed.host === req.get('host') && ['http:', 'https:'].includes(parsed.protocol);
  } catch { /* Origen inválido */ }
  const localDev = /^http:\/\/(localhost|127\.0\.0\.1):(4000|5173)$/.test(origin);
  if (!sameHost && !localDev && origin !== 'taskflow://app' && !extraOrigins.includes(origin)) {
    return res.status(403).json({ error: 'Origen no autorizado.' });
  }
  return cors({ origin, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] })(req, res, next);
});

app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ ok: connected, service: 'TaskFlow API', database: connected ? 'connected' : 'unavailable' });
});
app.use('/api/auth', authRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta de API no encontrada.' }));

const clientDist = resolve(projectRoot, 'web/dist');
if (existsSync(join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', (_req, res) => res.sendFile(join(clientDist, 'index.html')));
} else {
  app.get('/', (_req, res) => res.json({ message: 'API TaskFlow activa. Ejecuta npm run build para publicar la interfaz.' }));
}

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
  if (error.name === 'ValidationError') return res.status(400).json({ error: 'Los datos ingresados no son válidos.' });
  return res.status(500).json({ error: 'Ocurrió un error interno. Intenta nuevamente.' });
});

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 12000 });
  app.listen(PORT, '0.0.0.0', () => console.log(`TaskFlow listo en http://localhost:${PORT}`));
} catch (error) {
  console.error('No se pudo conectar a MongoDB:', error.message);
  process.exit(1);
}
