import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openShop, orderSchema, productSchema } from '../store.js';
const item = { id: 1, qty: 2, price: 229990 };
const order = (items = [item]) => ({ alias: 'Prueba', token: randomUUID(), items });

test('El catálogo inicial está validado', () => {
  const shop = openShop(':memory:');
  assert.equal(shop.products().length, 16);
  shop.products().forEach((p) => productSchema.parse(p));
  shop.db.close();
});
test('Pedido repetido, cambio de estado y devolución única de stock', () => {
  const shop = openShop(':memory:'),
    o = order();
  assert.deepEqual({ ...shop.checkout(o) }, { id: 1, total: 459980 });
  assert.equal(shop.checkout(o).id, 1);
  assert.equal(shop.products()[0].stock, 3);
  shop.changeStatus(1, 'Preparando');
  shop.changeStatus(1, 'Cancelado');
  assert.throws(() => shop.changeStatus(1, 'Cancelado'));
  assert.equal(shop.products()[0].stock, 5);
  shop.db.close();
});
test('No descuenta stock parcial ni permite precios desactualizados o productos ocultos', () => {
  const shop = openShop(':memory:');
  assert.throws(() => shop.checkout(order([item, { id: 2, qty: 7, price: 249990 }])));
  assert.throws(() => shop.checkout(order([{ ...item, price: 1 }])));
  assert.equal(shop.products()[0].stock, 5);
  shop.update({ ...shop.products()[0], active: false });
  assert.throws(() => shop.checkout(order()));
  assert.equal(shop.orders().length, 0);
  shop.db.close();
});
test('No sobrescribe cambios de inventario ni permite sobreventa', () => {
  const shop = openShop(':memory:'),
    original = shop.products()[0];
  shop.checkout(order([{ ...item, qty: 5 }]));
  assert.throws(() => shop.update(original));
  assert.throws(() => shop.checkout(order()));
  shop.changeStatus(1, 'Preparando');
  shop.changeStatus(1, 'Entregado');
  assert.throws(() => shop.changeStatus(1, 'Cancelado'));
  assert.equal(shop.products()[0].stock, 0);
  shop.db.close();
});
test('Rechaza líneas duplicadas, cantidades inválidas y descuentos improcedentes', () => {
  for (const items of [[], [item, item], [{ ...item, qty: 0 }], [{ ...item, qty: 1.5 }]]) {
    assert.equal(orderSchema.safeParse(order(items)).success, false);
  }
  const shop = openShop(':memory:');
  assert.equal(productSchema.safeParse({ ...shop.products()[0], previous: 10 }).success, false);
  shop.db.close();
});
