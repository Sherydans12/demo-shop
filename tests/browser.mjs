import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const dir = mkdtempSync(join(tmpdir(), 'vyra-'));
const password = randomUUID();
const host = 'http://127.0.0.1:39373';
mkdirSync('tmp', { recursive: true });
const child = spawn(process.execPath, ['server.js', '--production'], {
  env: {
    ...process.env,
    PORT: '39373',
    HOST: '127.0.0.1',
    PUBLIC_URL: '',
    DATA_DIR: dir,
    ADMIN_PASSWORD: password,
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('No se pudo iniciar el servidor');
    }),
  ]);
  browser = await chromium.launch({
    args: ['--disable-gpu'],
    channel: process.env.CHROME_CHANNEL || 'chrome',
  });
  const p = await browser.newPage({
    viewport: { width: 1366, height: 920 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  const button = (name) => p.getByRole('button', { name, exact: true });
  const click = (name) => button(name).click();
  const shot = (name) => p.screenshot({ path: 'tmp/' + name + '.png' });
  const data = async () => await (await p.request.get(host + '/api/admin')).json();
  assert.equal((await p.request.get(host + '/api/admin')).status(), 401);
  await p.goto(host, { waitUntil: 'networkidle' });
  await click('Siguiente');
  await shot('slide2');
  await click('Anterior');
  await click('Guardar en favoritos H1 Pro');
  await p.reload();
  await click('Favoritos');
  await p.getByRole('dialog').getByText('VYRA H1 Pro').click();
  await shot('detail');
  await click('Sumar unidad');
  await click('Agregar a la bolsa');
  await click('Finalizar compra');
  await p.getByLabel('Alias de prueba').fill('Oyente QA');
  await click('Confirmar pedido de prueba');
  await p.getByText('Pedido #1', { exact: true }).waitFor();
  await p.goto(host + '/admin');
  await p.getByLabel('Contraseña').fill(password);
  await click('Ingresar');
  await button('Editar H1 Pro').waitFor();
  await shot('admin');
  let state = await data();
  assert.equal(state.orders[0].total, 319980);
  assert.equal(state.products[0].stock, 6);
  await click('Pedidos');
  await click('Preparar');
  await p.getByText('Preparando', { exact: true }).filter({ visible: true }).first().waitFor();
  await click('Cancelar pedido');
  await click('Sí, cancelar');
  await p.locator('.status.Cancelado').waitFor();
  assert.equal((await data()).products[0].stock, 8);
  await click('Productos');
  await click('Editar H1 Pro');
  await p.getByLabel('Unidades').fill('2');
  await click('Guardar producto');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal((await data()).products[0].stock, 2);
  await click('Ocultar H1 Pro');
  await button('Mostrar H1 Pro').waitFor();
  await click('Nuevo producto');
  for (const [label, value] of Object.entries({
    Modelo: 'Prueba',
    Color: 'Azul',
    'Precio CLP': '50000',
    'Batería en horas': '20',
    Unidades: '5',
    'Función principal': 'Aislamiento',
    Descripción: 'Audífonos de prueba',
  }))
    await p.getByLabel(label, { exact: true }).fill(value);
  await p.locator('input[type=file]').setInputFiles('public/photos/3.webp');
  await click('Guardar producto');
  await button('Editar Prueba').waitFor();
  const added = (await data()).products.at(-1);
  assert.ok((await p.request.get(host + added.image)).ok());
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('admin-mobile');
  await click('Cerrar sesión');
  await button('Ingresar').waitFor();
  assert.equal((await p.request.get(host + '/api/admin')).status(), 401);
  await p.goto(host, { waitUntil: 'networkidle' });
  await click('Abrir menú');
  await click('Ofertas');
  assert.equal(await p.locator('article').count(), 2);
  await click('Buscar');
  await p.getByRole('searchbox').fill('prueba');
  await p.getByText('VYRA Prueba', { exact: true }).click();
  await click('Agregar a la bolsa');
  await shot('bag-mobile');
  await click('Eliminar Prueba');
  await click('Cerrar');
  for (const width of [320, 390, 600, 760, 900, 1024, 1280, 1536]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  }
  assert.deepEqual(errors, []);
  console.log(
    'OK · compra, favoritos, pedidos, stock, edición, alta con imagen, sesión, navegación móvil y anchos de 320 a 1536 px',
  );
} finally {
  await browser?.close();
  if (child.exitCode === null) {
    child.kill();
    await once(child, 'exit');
  }
  rmSync(dir, { recursive: true, force: true });
}
