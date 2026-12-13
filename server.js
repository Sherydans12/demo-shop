import express from 'express';
import { randomUUID, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
import { openShop, orderSchema, productSchema } from './store.js';

const prod = process.argv.includes('--production');
const dir = resolve(process.env.DATA_DIR || './data');
const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 16)
  throw Error('Configura ADMIN_PASSWORD con al menos 16 caracteres.');
const publicUrl = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL) : null;
const secure = publicUrl?.protocol === 'https:';
if (prod && !secure && process.env.HOST !== '127.0.0.1')
  throw Error('Configura PUBLIC_URL con el origen HTTPS de la tienda.');
if (!prod) {
  const { build } = await import('vite');
  await build();
}
mkdirSync(join(dir, 'uploads'), { recursive: true });
const shop = openShop(join(dir, 'vyra.db'));
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
  });
  next();
});

const sessions = new Map(),
  limits = new Map();
const hash = (value) => createHash('sha256').update(value).digest();
const sessionId = (req) => req.headers.cookie?.match(/(?:^|; *)vyra=([a-f0-9]{64})(?:;|$)/)?.[1];
const authenticated = (req) => sessions.get(sessionId(req)) > Date.now();
const cookieOptions = { httpOnly: true, secure, sameSite: 'strict', path: '/api' };
setInterval(() => {
  for (const [key, time] of sessions) if (time < Date.now()) sessions.delete(key);
  for (const [key, entry] of limits) if (entry.until < Date.now()) limits.delete(key);
}, 60000).unref();

function throttle(max) {
  return (req, res, next) => {
    const key = req.path + '|' + req.ip;
    const now = Date.now();
    if (!(limits.get(key)?.until > now)) limits.set(key, { until: now + 60000, count: 0 });
    if (++limits.get(key).count > max)
      return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
    next();
  };
}

app.use(
  '/api',
  (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (
      req.method !== 'GET' &&
      (req.get('X-Vyra') !== '1' ||
        (req.get('Origin') &&
          req.get('Origin') !== (publicUrl?.origin || 'http://' + req.get('host'))))
    )
      return res.status(403).json({ error: 'Origen inválido.' });
    next();
  },
  express.json({ limit: '48kb' }),
);
app.get('/health', (_, res) => res.json({ ok: shop.db.prepare('SELECT 1').get() != null }));
app.get('/api/products', (_, res) => res.json(shop.products().filter((p) => p.active)));
app.post('/api/orders', throttle(40), (req, res) => {
  const data = orderSchema.safeParse(req.body);
  if (!data.success) return res.status(400).json({ error: 'Revisa tu alias y los productos.' });
  try {
    res.status(201).json(shop.checkout(data.data));
  } catch {
    res.status(409).json({ error: 'El precio o el stock cambió. Revisa tu bolsa.' });
  }
});
app.post('/api/login', throttle(8), (req, res) => {
  if (
    typeof req.body?.password !== 'string' ||
    !timingSafeEqual(hash(req.body.password), hash(password))
  )
    return res.status(401).json({ error: 'Contraseña incorrecta.' });
  const token = randomBytes(32).toString('hex');
  const maxAge = 8 * 60 * 60 * 1000;
  sessions.set(token, Date.now() + maxAge);
  res.cookie('vyra', token, { ...cookieOptions, maxAge }).json({ ok: true });
});
app.post('/api/logout', (req, res) => {
  sessions.delete(sessionId(req));
  res.clearCookie('vyra', cookieOptions).json({ ok: true });
});
app.use('/api/admin', (req, res, next) =>
  authenticated(req) ? next() : res.status(401).json({ error: 'Inicia sesión para continuar.' }),
);
app.get('/api/admin', (_, res) => res.json({ products: shop.products(), orders: shop.orders() }));
app.post(
  '/api/admin/image',
  express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: '5mb' }),
  async (req, res) => {
    const file = randomUUID() + '.webp';
    if (!Buffer.isBuffer(req.body))
      return res.status(400).json({ error: 'Usa una foto JPG, PNG o WebP.' });
    try {
      await sharp(req.body, { limitInputPixels: 24000000 })
        .rotate()
        .resize(950, 950, { fit: 'contain', background: '#f4f4f4' })
        .webp({ quality: 88 })
        .toFile(join(dir, 'uploads', file));
      res.json({ image: '/uploads/' + file });
    } catch {
      res
        .status(400)
        .json({ error: 'No se pudo procesar la imagen. Prueba con otra más pequeña.' });
    }
  },
);
app.post('/api/admin/products', (req, res) => {
  const data = productSchema.safeParse(req.body);
  if (!data.success)
    return res.status(400).json({
      error: 'Revisa los campos. El precio anterior debe ser mayor que el actual o cero.',
    });
  const { id, version } = req.body,
    p = data.data;
  if (
    ![p.image, ...p.gallery].every((path) =>
      existsSync(join(path.startsWith('/uploads/') ? dir : 'dist', path)),
    )
  )
    return res.status(400).json({ error: 'Falta la foto del producto.' });
  if (id === undefined) return res.json({ id: shop.add(p) });
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(version)) return res.sendStatus(400);
  try {
    shop.update({ id, version, ...p });
    res.json({ id });
  } catch {
    res.status(409).json({ error: 'El stock o la ficha cambió. Cierra el editor y actualiza.' });
  }
});
app.patch('/api/admin/orders/:id', (req, res) => {
  try {
    shop.changeStatus(Number(req.params.id), req.body.status);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: 'Estado no disponible. Actualiza los pedidos.' });
  }
});
app.use('/api', (_, res) => res.status(404).json({ error: 'Ruta inválida.' }));
app.use('/uploads', express.static(join(dir, 'uploads'), { index: false }));
app.use(express.static('dist'));
app.get(['/admin', '/producto/:id/:slug', '/producto/:id'], (_, res) =>
  res.sendFile(resolve('dist/index.html')),
);
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    error:
      err.status === 413
        ? 'Archivo demasiado grande. Máximo 5 MB.'
        : 'No fue posible procesar la solicitud.',
  });
});
const port = Number(process.env.PORT || 3000);
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('VYRA en puerto ' + port));
