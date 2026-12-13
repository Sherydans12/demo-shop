import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { catalog } from '../seed.js';
import { openShop } from '../store.js';

test('Las galerías tienen entre tres y seis fotos locales válidas', async () => {
  for (const p of catalog) {
    const photos = [p.image, ...p.gallery];
    assert.ok(photos.length >= 3 && photos.length <= 6);
    assert.equal(new Set(photos).size, photos.length);
    for (const file of photos) {
      const { width, height, format } = await sharp('public' + file).metadata();
      assert.ok(width > 200 && height > 200, file);
      assert.equal(format, 'webp');
    }
  }
});

test('La migración conserva pedidos, admite su cancelación y no duplica el catálogo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vyra-legacy-'));
  const file = join(dir, 'old.db');
  try {
    const db = new DatabaseSync(file);
    db.exec(`CREATE TABLE products(id INTEGER PRIMARY KEY AUTOINCREMENT,data TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE orders(id INTEGER PRIMARY KEY AUTOINCREMENT,token TEXT UNIQUE NOT NULL,created INTEGER NOT NULL,alias TEXT NOT NULL,items TEXT NOT NULL,total INTEGER NOT NULL,status TEXT NOT NULL);`);
    const add = db.prepare('INSERT INTO products(data) VALUES (?)');
    add.run(JSON.stringify({ name: 'H1 Pro', image: '/photos/1.webp', stock: 3, active: true }));
    add.run(
      JSON.stringify({
        name: 'Producto personalizado',
        image: '/photos/2.webp',
        stock: 7,
        active: true,
      }),
    );
    db.prepare(
      "INSERT INTO orders(token,created,alias,items,total,status) VALUES('test',0,'QA',?,100,'Pendiente')",
    ).run(JSON.stringify([{ id: 1, qty: 2 }]));
    db.close();
    const first = openShop(file);
    assert.equal(first.products().length, catalog.length + 1);
    assert.equal(first.products()[0].name, 'Producto personalizado');
    first.changeStatus(1, 'Cancelado');
    assert.equal(
      JSON.parse(first.db.prepare('SELECT data FROM products WHERE id=1').get().data).stock,
      5,
    );
    first.db.close();
    const second = openShop(file);
    assert.equal(second.products().length, catalog.length + 1);
    assert.equal(second.orders()[0].status, 'Cancelado');
    second.db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
