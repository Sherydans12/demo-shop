import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  RefreshCw,
  LogOut,
  LockKeyhole,
  ShoppingBag,
  Boxes,
  PanelsTopLeft,
  Check,
  Package,
  ClipboardList,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Logo, IconButton, Modal, request, money, normalize } from './shared';
import { Inventory, SearchBox } from './Inventory';
import { Storefront } from './AdminPreview';
import { Editor } from './Editor';
import './admin.css';

const pending = (o) => ['Pendiente', 'Preparando'].includes(o.status);
function Orders({ orders, busy, change }) {
  const [q, search] = useState(''),
    [filter, choose] = useState('Todos');
  const results = orders.filter(
    (o) =>
      normalize(['#' + o.id, o.alias, ...o.items.map((i) => i.name)].join(' ')).includes(
        normalize(q),
      ) &&
      (filter === 'Todos' || (filter === 'Abiertos' ? pending(o) : o.status === filter)),
  );
  return (
    <>
      <div className="admintitle">
        <h1>Pedidos</h1>
        <small>
          {orders.filter(pending).length} por atender · {orders.length} en total · Compras simuladas
        </small>
      </div>
      <div className="orderlist">
        <div className="toolbar">
          <SearchBox q={q} search={search} placeholder="N.º, alias o producto" />
          <select
            aria-label="Filtrar pedidos"
            value={filter}
            onChange={(e) => choose(e.target.value)}
          >
            {['Todos', 'Abiertos', 'Pendiente', 'Preparando', 'Entregado', 'Cancelado'].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        {results.length ? (
          results.map((o) => <Order key={o.id} o={o} busy={busy} change={change} />)
        ) : (
          <div className="empty">
            <ClipboardList size={32} />
            {orders.length
              ? 'Sin pedidos para estos filtros.'
              : 'Aquí aparecerán los pedidos de prueba.'}
            {orders.length > 0 ? (
              <button
                className="link"
                onClick={() => {
                  search('');
                  choose('Todos');
                }}
              >
                Limpiar filtros
              </button>
            ) : (
              <a className="link" href="/" target="_blank" rel="noreferrer">
                Ir a la tienda
                <ArrowUpRight size={17} />
              </a>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function Order({ o, change, busy }) {
  return (
    <article className="order">
      <div className="spread">
        <h3>
          #{o.id} · {o.alias}
        </h3>
        <b className={'status ' + o.status}>{o.status}</b>
      </div>
      <small>{new Date(o.created).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}</small>
      {o.items.map((i) => (
        <div className="spread orderitem" key={i.id}>
          <span>
            {i.qty} × {i.name} · {i.color}
          </span>
          <span>{money(i.qty * i.price)}</span>
        </div>
      ))}
      <div className="spread">
        <b>Total {money(o.total)}</b>
        {['Pendiente', 'Preparando'].includes(o.status) && (
          <div className="ops">
            <button className="link" disabled={busy} onClick={() => change(o.id, 'Cancelado')}>
              Cancelar pedido
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => change(o.id, o.status === 'Pendiente' ? 'Preparando' : 'Entregado')}
            >
              {o.status === 'Pendiente' ? <Package size={16} /> : <Check size={16} />}
              {o.status === 'Pendiente' ? 'Preparar' : 'Marcar entregado'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
export default function Admin() {
  const [data, set] = useState(),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [tab, choose] = useState('Productos');
  const [selected, select] = useState(),
    [notice, notify] = useState(''),
    [revealed, reveal] = useState(false),
    [editor, edit] = useState(),
    [cancel, ask] = useState(null);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => notify(''), 3200);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    document.title = 'Administración · VYRA';
    run(null, true);
  }, []);
  async function run(action, initial = false, message = '') {
    if (busy) return;
    notify('');
    wait(true);
    warn('');
    try {
      if (action) await action();
      set(await request('admin'));
      notify(message);
      edit(null);
      ask(null);
    } catch (e) {
      if (e.status === 401 || initial) {
        reveal(false);
        set(null);
        edit(null);
        ask(null);
      }
      if (!(initial && e.status === 401)) warn(e.message);
    } finally {
      wait(false);
    }
  }
  function save(p, photos) {
    run(
      async () => {
        if (photos) {
          const paths = [];
          for (const photo of photos)
            paths.push(
              typeof photo === 'string' ? photo : (await request('admin/image', photo)).image,
            );
          p.image = paths[0];
          p.gallery = paths.slice(1);
        }
        const { id } = await request('admin/products', p);
        select(id);
      },
      false,
      p.name +
        (editor
          ? ' guardado'
          : products.find((item) => item.id === p.id)?.active !== p.active
            ? p.active
              ? ' visible en la tienda'
              : ' oculto de la tienda'
            : p.featured
              ? ' en destacados'
              : ' retirado de destacados'),
    );
  }
  function change(id, status) {
    if (status === 'Cancelado' && !cancel) {
      warn('');
      ask(id);
      return;
    }
    run(
      () => request('admin/orders/' + id, { status }, 'PATCH'),
      false,
      'Pedido #' + id + ' · ' + status,
    );
  }
  const products = data?.products || [],
    orders = data?.orders || [];

  function openEditor(p, quick = false) {
    warn('');
    edit({ p, quick });
  }
  function close() {
    if (!busy) {
      warn('');
      edit(null);
      ask(null);
    }
  }
  const alert = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );
  if (data === undefined) return <div className="loading">Cargando panel…</div>;
  if (!data)
    return (
      <main className="login">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const password = new FormData(e.currentTarget).get('password');
            run(() => request('login', { password }));
          }}
        >
          <Logo />
          <h1>Administración</h1>
          <p>Ingresa tu contraseña para gestionar la tienda.</p>
          <label htmlFor="password">Contraseña</label>
          <div className="password">
            <input
              id="password"
              required
              type={revealed ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
            />
            <IconButton
              label={revealed ? 'Ocultar clave' : 'Mostrar clave'}
              onClick={() => reveal(!revealed)}
            >
              {revealed ? <EyeOff /> : <Eye />}
            </IconButton>
          </div>
          {alert}
          <button className="primary wide" disabled={busy}>
            <LockKeyhole size={18} />
            Ingresar
          </button>
          <a className="link center" href="/">
            Volver a la tienda
          </a>
        </form>
      </main>
    );
  return (
    <div className="admin">
      <header>
        <div className="wrap spread">
          <Logo />

          <div className="adminnav">
            {[
              [Boxes, 'Productos'],
              [ShoppingBag, 'Pedidos'],
              [PanelsTopLeft, 'Portada'],
            ].map(([Icon, name]) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={tab === name}
                onClick={() => {
                  warn('');
                  choose(name);
                }}
              >
                <Icon size={18} />
                {name}
                {name === 'Pedidos' && orders.some(pending) && (
                  <b>{orders.filter(pending).length}</b>
                )}
              </button>
            ))}
          </div>
          <div className="ops">
            <a className="link" href="/" target="_blank" rel="noreferrer">
              Ver tienda <ArrowUpRight size={17} />
            </a>
            <IconButton
              label="Actualizar"
              onClick={() => run(null, false, 'Panel actualizado')}
              disabled={busy}
            >
              <RefreshCw />
            </IconButton>
            <IconButton
              label="Cerrar sesión"
              onClick={() => run(() => request('logout', {}), true)}
            >
              <LogOut />
            </IconButton>
          </div>
        </div>
      </header>
      <main className="wrap">
        {!editor && !cancel && alert}
        {tab === 'Productos' ? (
          <Inventory
            products={products}
            busy={busy}
            edit={openEditor}
            save={save}
            selected={selected}
            select={select}
          />
        ) : tab === 'Pedidos' ? (
          <Orders orders={orders} busy={busy} change={change} />
        ) : (
          <>
            <div className="admintitle">
              <h1>Portada de la tienda</h1>
              <small>
                Vista de los productos publicados. Los cambios en destacados se aplican al instante.
              </small>
            </div>
            <Storefront products={products} busy={busy} edit={openEditor} save={save} />
          </>
        )}
        {notice && (
          <div role="status" className="adminnotice">
            <Check size={18} />
            {notice}
          </div>
        )}
        {editor && (
          <Editor
            initial={editor.p}
            quick={editor.quick}
            products={products}
            close={close}
            save={save}
            busy={busy}
            error={error}
          />
        )}
        {cancel && (
          <Modal title={'¿Cancelar pedido #' + cancel + '?'} onClose={close}>
            <p>Las unidades volverán al inventario. La cancelación es definitiva.</p>
            {alert}
            <div className="spread">
              <button className="link" onClick={close}>
                Volver
              </button>
              <button
                disabled={busy}
                className="primary"
                onClick={() => change(cancel, 'Cancelado')}
              >
                Sí, cancelar
              </button>
            </div>
          </Modal>
        )}
      </main>
    </div>
  );
}
