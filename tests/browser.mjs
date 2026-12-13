import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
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

  // Check the active dialog too: it can clip controls even when the page fits.
  const checkLayout = async (view) => {
    const original = p.viewportSize();
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [600, 800],
      [768, 1024],
      [812, 375],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      const issues = await p.evaluate(() => {
        const root =
          Array.from(document.querySelectorAll('dialog[open]')).at(-1) || document.documentElement;
        const issues = [];
        if (root.scrollWidth > root.clientWidth + 1) issues.push('desborde horizontal');
        for (const el of root.querySelectorAll(
          '.toolbar input,.toolbar select,.mobilelinks button,.buy .primary,.gallerynav,.item .qty,.edfooter button,.adminnav button,.order .ops button,.filters select,.modalhead .icon,.quickactions .fullproduct',
        )) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const bounds = root.getBoundingClientRect();
          if (r.left < bounds.left - 1 || r.right > bounds.right + 1)
            issues.push(el.className || el.tagName);
          if (el.closest('.edfooter') && r.bottom > innerHeight)
            issues.push('guardar fuera de pantalla');
        }
        return issues;
      });
      assert.deepEqual(issues, [], view + ' en ' + width + 'x' + height);
    }
    await p.setViewportSize(original);
  };
  const data = async () => await (await p.request.get(host + '/api/admin')).json();
  assert.equal((await p.request.get(host + '/api/admin')).status(), 401);
  await p.goto(host, { waitUntil: 'networkidle' });
  await button('Reproducir carrusel').waitFor();
  assert.equal(await p.locator('.brands img').count(), 4);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.locator('.tone-pro.showing').waitFor();
  await click('Pausar carrusel');
  assert.equal(
    await p.locator('.track i').evaluate((el) => getComputedStyle(el).animationPlayState),
    'paused',
  );
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await shot('slide2');
  for (const width of [320, 375, 390, 540, 700, 701, 820, 931, 1110, 1280, 1600]) {
    await p.setViewportSize({ width, height: 860 });
    const logosFit = await p.locator('.brands img').evaluateAll((imgs) =>
      imgs.every((img) => {
        const rect = img.getBoundingClientRect(),
          box = img.parentElement.getBoundingClientRect();
        const sony = img.alt === 'Sony';
        const minHeight = innerWidth < 701 ? (sony ? 14 : 35) : sony ? 22 : 43;
        return (
          img.naturalWidth > 0 &&
          rect.height >= minHeight &&
          rect.width <= box.width &&
          box.height >= 44
        );
      }),
    );
    assert.ok(logosFit, 'Logos en ' + width + 'px');
    const heroHeight = await p.locator('.hero').evaluate((el) => el.offsetHeight);
    for (let i = 0; i < 4; i++) {
      await click('Siguiente');
      const fits = await p.evaluate((height) => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const hero = box('.hero'),
          title = box('.showing h1'),
          offer = box('.showing .offer');
        if (
          document.documentElement.scrollWidth > innerWidth ||
          title.top < hero.top ||
          Math.round(hero.height) !== height
        )
          return false;
        if (innerWidth > 700) return offer.bottom < box('.controls').top;
        const photo = box('.showing .heroart img');
        const copy = box('.showing .mobile-copy');
        const price = box('.showing .campaign-price');
        const action = box('.showing .offer button');
        const track = box('.hero .track');
        return (
          photo.top < title.top &&
          box('.showing .heroart').bottom <= title.top + 1 &&
          title.bottom <= copy.top &&
          copy.bottom <= offer.top &&
          price.right < action.left &&
          action.height >= 44 &&
          offer.bottom <= track.top + 1 &&
          track.bottom <= hero.bottom + 1
        );
      }, heroHeight);
      assert.ok(fits, 'Banner ' + i + ' en ' + width + 'px');
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await shot('mobile-home');
  const campaign = await p.locator('.showing .mobile-copy strong').textContent();
  await click('Ver producto');
  await p.getByRole('dialog', { name: campaign, exact: true }).waitFor();
  await click('Cerrar');
  await p.locator('.guide summary').first().click();
  await p.locator('.guide details[open] p').waitFor();
  await p.locator('.guide summary').first().click();
  await click('Volver arriba');
  await p.getByRole('button', { name: 'Para entrenar' }).click();
  await p.getByRole('heading', { name: 'Deporte', exact: true }).waitFor();
  await p.getByRole('link', { name: 'VYRA, inicio' }).first().click();
  await button('Reproducir carrusel').waitFor();
  await p.setViewportSize({ width: 1366, height: 920 });
  await p.keyboard.press('/');
  await p.getByRole('searchbox').waitFor();
  await p.keyboard.press('Escape');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  await click('Ver productos de JBL');
  assert.equal(await p.locator('article').count(), 2);
  await p.getByRole('banner').getByRole('link', { name: 'Inicio', exact: true }).click();
  await p.locator('.hero').waitFor();
  await click('Mostrar más modelos');
  assert.equal(await p.locator('article').count(), 16);
  await click('Marcas');
  await p.getByRole('dialog').getByText('Apple', { exact: true }).click();
  assert.equal(await p.locator('article').count(), 2);
  await p.getByRole('button', { name: 'Ver AirPods Pro 3', exact: true }).click();
  await p.getByRole('link', { name: 'Ver detalles' }).click();
  await click('Volver');
  await p.getByRole('heading', { name: 'Apple', exact: true }).waitFor();
  await p.locator('select[aria-label="Filtrar por marca"]').selectOption('Sony');
  await click('Guardar en favoritos WH-1000XM5');
  await p.reload();
  await click('Favoritos');
  await p.getByRole('dialog').getByText('Sony WH-1000XM5').click();
  await shot('detail');
  await checkLayout('Vista rápida');
  await p.getByRole('link', { name: 'Ver detalles' }).click();
  await button('Foto siguiente').waitFor();
  await p.reload({ waitUntil: 'networkidle' });
  await shot('product');
  await checkLayout('Ficha de producto');
  await click('Foto siguiente');
  assert.ok((await p.locator('.frame img').getAttribute('src')).endsWith('xm5-2.webp'));
  await click('Ampliar imagen');
  await p.getByRole('dialog').getByRole('button', { name: 'Foto siguiente' }).click();
  await click('Cerrar');
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('product-mobile');
  await p.setViewportSize({ width: 1366, height: 920 });
  await click('Sumar unidad');
  await click('Agregar a la bolsa');
  await checkLayout('Bolsa');
  await click('Finalizar compra');
  await checkLayout('Confirmación de compra');
  await p.getByLabel('Alias de prueba').fill('Oyente QA');
  await click('Confirmar pedido de prueba');
  await p.getByText('Pedido #1', { exact: true }).waitFor();
  await p.goto(host + '/admin');
  await p.getByLabel('Contraseña').fill(password);
  await click('Ingresar');
  await button('Editar WH-1000XM5').waitFor();
  await shot('admin');
  let state = await data();
  assert.equal(state.orders[0].total, 459980);
  assert.equal(state.products[0].stock, 3);

  await p.getByLabel('Filtrar por marca').selectOption('Sony');
  await p.getByRole('button', { name: /^Stock bajo/ }).click();
  await p.getByRole('searchbox').fill('xm5');
  assert.equal(await p.locator('.itemrow').count(), 1);
  const downloading = p.waitForEvent('download');
  await click('Exportar CSV');
  const csv = readFileSync(await (await downloading).path(), 'utf8');
  assert.equal(csv.split('\r\n').length, 2);
  assert.ok(csv.includes('WH-1000XM5'));
  await click('Cambiar precio de WH-1000XM5');
  await p.getByLabel('Precio CLP', { exact: true }).fill('300000');
  assert.ok(await button('Guardar producto').isDisabled());
  await p.getByLabel('Precio CLP', { exact: true }).fill('149995');
  assert.equal(await p.locator('.editor .tag').textContent(), '-50%');
  await click('Restar una unidad');
  assert.equal(await p.locator('.changes .changed').count(), 2);
  await shot('admin-quick');
  await click('Guardar producto');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal((await data()).products[0].stock, 2);
  await click('Cambiar stock de WH-1000XM5');
  await click('Sumar una unidad');
  await p.getByLabel('Precio CLP', { exact: true }).fill('229990');
  await click('Guardar producto');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  await click('Portada');
  assert.equal(await p.locator('.campaign').count(), 4);
  await click('Quitar de destacados WH-1000XM5');
  await click('Destacar WH-1000XM5');
  await button('Quitar de destacados WH-1000XM5').waitFor();
  await click('Pedidos');
  await checkLayout('Pedidos');
  await click('Preparar');
  await p.getByText('Preparando', { exact: true }).filter({ visible: true }).first().waitFor();
  await click('Cancelar pedido');
  await click('Sí, cancelar');
  await p.locator('.status.Cancelado').waitFor();
  assert.equal((await data()).products[0].stock, 5);
  await click('Productos');
  await click('Editar WH-1000XM5');

  await shot('admin-edit');
  await checkLayout('Editor');
  await p.setViewportSize({ width: 390, height: 700 });
  const form = p.locator('#productform');
  await form.hover();
  await p.mouse.wheel(0, 3000);
  await p.waitForFunction(() => document.querySelector('#productform').scrollTop > 0);
  await p.locator('.mobilepreview').click();
  await p.locator('.editor .shoppreview').waitFor();
  await p.locator('.mobilepreview').click();
  assert.ok(await form.evaluate((el) => el.scrollTop > 0));
  await p.setViewportSize({ width: 1366, height: 920 });
  await p.getByLabel('Modelo', { exact: true }).fill('Modelo en borrador');
  await p.getByLabel('Unidades').fill('0');
  assert.equal(await p.locator('.editor .tag').textContent(), 'Agotado');
  await click('Usar foto 2 como portada');
  await p.getByText(/se quitará el banner/).waitFor();
  await p.locator('.editor .shoppreview .secondary').click();
  assert.equal(await p.locator('.sampledetail h1').textContent(), 'Modelo en borrador');
  assert.ok((await p.locator('.frame img').getAttribute('src')).endsWith('xm5-2.webp'));
  await click('Foto siguiente');
  await p.keyboard.press('Escape');
  await click('Cancelar');
  await click('Descartar');
  assert.equal(await p.evaluate(() => document.body.style.overflow), '');
  assert.equal((await data()).products[0].name, 'WH-1000XM5');
  await click('Editar WH-1000XM5');
  await p.getByLabel('Unidades').fill('2');
  await click('Guardar producto');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal((await data()).products[0].stock, 2);
  await click('Ocultar WH-1000XM5');
  await button('Mostrar WH-1000XM5').waitFor();
  await click('Nuevo producto');
  for (const [label, value] of Object.entries({
    Marca: 'Sony',
    Modelo: 'Prueba',
    Color: 'Azul',
    'Precio CLP': '50000',
    'Batería en horas': '20',
    Unidades: '5',
    'Función principal': 'Aislamiento',
    Descripción: 'Audífonos de prueba',
  }))
    await p.getByLabel(label, { exact: true }).fill(value);
  await p
    .locator('input[type=file]')
    .setInputFiles(['public/audio/xm6-1.webp', 'public/audio/xm6-2.webp']);
  await click('Usar foto 2 como portada');
  await click('Guardar producto');
  await button('Editar Prueba').waitFor();
  const added = (await data()).products.at(-1);
  assert.ok((await p.request.get(host + added.image)).ok());
  assert.equal(added.gallery.length, 1);
  assert.ok((await p.request.get(host + added.gallery[0])).ok());
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('admin-mobile');
  await p.getByLabel('Filtrar inventario').selectOption({ label: 'Ocultos (1)' });
  assert.equal(await p.locator('.itemrow').count(), 1);
  await p.getByLabel('Filtrar inventario').selectOption('0');
  await p.locator('.itemrow .inspect').first().click();
  await p.locator('.mobilecard .shoppreview .secondary').click();
  await p.locator('.sampledetail .frame img').waitFor();
  await checkLayout('Vista previa del panel');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await click('Editar WH-1000XM5');
  await p.locator('.mobilepreview').click();
  await p
    .locator('.editor .location')
    .getByText(/Oculto/)
    .waitFor();
  await p.keyboard.press('Escape');
  for (const width of [320, 390, 600, 720, 820, 1024, 1050, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await click('Cerrar sesión');
  await button('Ingresar').waitFor();
  assert.equal((await p.request.get(host + '/api/admin')).status(), 401);
  await p.goto(host, { waitUntil: 'networkidle' });
  await click('Abrir menú');
  await checkLayout('Menú');
  await click('Ofertas');
  await checkLayout('Filtros');
  assert.equal(await p.locator('article').count(), 5);
  await click('Buscar');
  await p.getByRole('searchbox').fill('prueba');
  await p.getByText('Sony Prueba', { exact: true }).click();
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
    'OK · compra, favoritos, pedidos, stock, CSV, portada, vista previa, edición, alta con imagen, sesión, navegación móvil y anchos de 320 a 1536 px',
  );
} finally {
  await browser?.close();
  if (child.exitCode === null) {
    child.kill();
    await once(child, 'exit');
  }
  rmSync(dir, { recursive: true, force: true });
}
