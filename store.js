import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { catalog } from './seed.js';

const label = z.string().trim().min(1).max(60);
const cost = z.int().min(0).max(99999999);
export const productSchema = z
  .object({
    name: label,
    category: z.enum(['Over-ear', 'On-ear', 'In-ear', 'Deportivos']),
    color: label,
    price: cost.min(1),
    previous: cost,
    stock: z.int().min(0).max(9999),
    hours: z.int().min(1).max(500),
    feature: label,
    description: z.string().trim().min(1).max(700),
    image: z.string().regex(/^\/(photos\/[1-8]|uploads\/[a-f0-9-]{36})\.webp$/),
    active: z.boolean(),
    featured: z.boolean().optional(),
    isNew: z.boolean().optional(),
  })
  .refine((p) => !p.previous || p.previous > p.price);
export const orderSchema = z
  .object({
    token: z.uuid(),
    alias: z.string().trim().min(2).max(40),
    items: z
      .array(z.object({ id: z.int().positive(), qty: z.int().positive().max(99), price: cost }))
      .min(1)
      .max(100),
  })
  .refine((o) => new Set(o.items.map((i) => i.id)).size === o.items.length);
export const transitions = {
  Pendiente: ['Preparando', 'Cancelado'],
  Preparando: ['Entregado', 'Cancelado'],
  Entregado: [],
  Cancelado: [],
};

export function openShop(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL,
      created INTEGER NOT NULL, alias TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL);`);
  function transaction(task) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = task();
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  const add = (p) =>
    Number(
      db.prepare('INSERT INTO products(data) VALUES (?)').run(JSON.stringify(p)).lastInsertRowid,
    );
  if (!db.prepare('SELECT 1 FROM products LIMIT 1').get()) transaction(() => catalog.forEach(add));
  const rowProduct = (row) =>
    row && {
      id: row.id,
      version: row.version,
      featured: row.id <= 4,
      isNew: row.id === 2,
      ...JSON.parse(row.data),
    };
  const get = (id) => rowProduct(db.prepare('SELECT * FROM products WHERE id=?').get(id));
  function update({ id, version, ...data }) {
    const result = db
      .prepare('UPDATE products SET data=?,version=version+1 WHERE id=? AND version=?')
      .run(JSON.stringify(data), id, version);
    if (!result.changes)
      throw new Error('El catálogo cambió. Actualiza la página antes de editar.');
  }
  function checkout({ token, alias, items }) {
    return transaction(() => {
      const existing = db.prepare('SELECT id,total FROM orders WHERE token=?').get(token);
      if (existing) return existing;
      let total = 0;
      const lines = items.map(({ id, qty, price }) => {
        const p = get(id);
        if (!p?.active || p.price !== price || p.stock < qty)
          throw new Error('El precio o el stock cambió. Revisa tu bolsa.');
        total += qty * p.price;
        update({ ...p, stock: p.stock - qty });
        return { id, qty, price, name: p.name, color: p.color };
      });
      const { lastInsertRowid } = db
        .prepare(
          "INSERT INTO orders(token,created,alias,items,total,status) VALUES(?,?,?,?,?,'Pendiente')",
        )
        .run(token, Date.now(), alias, JSON.stringify(lines), total);
      return { id: Number(lastInsertRowid), total };
    });
  }
  function changeStatus(id, status) {
    transaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id=?').get(id);
      if (!order || !transitions[order.status].includes(status))
        throw new Error('Cambio de estado no disponible. Actualiza los pedidos.');
      if (status === 'Cancelado')
        for (const item of JSON.parse(order.items)) {
          const p = get(item.id);
          update({ ...p, stock: p.stock + item.qty });
        }
      db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id);
    });
  }
  return {
    db,
    add,
    update,
    checkout,
    changeStatus,
    products: () => db.prepare('SELECT * FROM products ORDER BY id').all().map(rowProduct),
    orders: () =>
      db
        .prepare('SELECT id,alias,created,items,total,status FROM orders ORDER BY id DESC')
        .all()
        .map((o) => ({ ...o, items: JSON.parse(o.items) })),
  };
}
