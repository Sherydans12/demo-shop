import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  RefreshCw,
  LogOut,
  Plus,
  Pencil,
  Check,
  Eye,
  EyeOff,
  Trash2,
  Star,
  LockKeyhole,
} from 'lucide-react';
import { Logo, IconButton, Modal, request, money, normalize, categories } from './shared';
import './admin.css';

const blank = {
  brand: '',
  usage: 'Música',
  batteryNote: 'por carga',
  extras: '',
  gallery: [],
  name: '',
  category: 'Over-ear',
  color: '',
  price: '',
  previous: 0,
  stock: 0,
  hours: '',
  description: '',
  feature: '',
  active: true,
  featured: false,
  isNew: false,
  image: '',
};

function Editor({ initial, close, save, busy, error }) {
  const [p, set] = useState(initial),
    [photos, arrange] = useState(() => [initial.image, ...initial.gallery].filter(Boolean));
  const [problem, report] = useState('');
  const [previews, view] = useState([]);
  useEffect(() => {
    const urls = photos.map((photo) =>
      typeof photo === 'string' ? photo : URL.createObjectURL(photo),
    );
    view(urls);
    return () => urls.filter((u) => u.startsWith('blob:')).forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);
  function attach(e) {
    const files = Array.from(e.target.files);
    e.target.value = '';
    if (files.length + photos.length > 6) return report('Elige hasta seis fotos en total.');
    if (files.some((f) => f.size > 5242880))
      return report('Cada foto debe pesar como máximo 5 MB.');
    report('');
    arrange([...photos, ...files]);
  }
  const input = (k) => ({
    required: true,
    value: p[k],
    onChange: (e) => set({ ...p, [k]: e.target.value }),
  });
  return (
    <Modal title={p.id ? 'Editar producto' : 'Nuevo producto'} onClose={close} kind="editor">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!photos.length) return;
          save(
            { ...p, stock: +p.stock, hours: +p.hours, price: +p.price, previous: +p.previous },
            photos,
          );
        }}
      >
        <div className="fields">
          <label>
            Marca
            <input {...input('brand')} maxLength={60} placeholder="Ej. Sony" />
          </label>
          <label>
            Uso recomendado
            <select {...input('usage')}>
              {['Música', 'Trabajo', 'Deporte'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Modelo
            <input {...input('name')} maxLength={60} placeholder="Ej. WH-1000XM5" />
          </label>
          <label>
            Formato
            <select {...input('category')}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Color
            <input {...input('color')} maxLength={60} />
          </label>
          <label>
            Batería en horas
            <input {...input('hours')} type="number" min="0.5" step="0.5" max="500" />
          </label>
          <label>
            Precio CLP
            <input {...input('price')} type="number" min="1" max="99999999" />
          </label>
          <label>
            Precio anterior CLP
            <input
              {...input('previous')}
              required={false}
              type="number"
              min="0"
              max="99999999"
              placeholder="0 para quitar oferta"
            />
          </label>
          <label>
            Unidades
            <input {...input('stock')} type="number" min="0" max="9999" />
          </label>
          <label>
            Función principal
            <input {...input('feature')} maxLength={60} placeholder="Ej. Modo ambiente" />
          </label>
          <label>
            Condición de batería
            <input {...input('batteryNote')} maxLength={60} />
          </label>
          <label>
            Más detalles
            <input {...input('extras')} required={false} maxLength={180} />
          </label>
        </div>
        <label>
          Descripción
          <textarea {...input('description')} maxLength={700} rows="3" />
        </label>
        <label>
          Fotos ({photos.length}/6) · JPG, PNG o WebP de hasta 5 MB
          <input
            type="file"
            multiple
            disabled={busy || photos.length === 6}
            accept="image/jpeg,image/png,image/webp"
            onChange={attach}
          />
        </label>
        <div className="editphotos">
          {previews.map((url, i) => (
            <div key={i}>
              <img src={url} alt={'Foto ' + (i + 1)} />
              <div className="spread">
                <IconButton
                  label={i === 0 ? 'Portada' : 'Usar foto ' + (i + 1) + ' como portada'}
                  disabled={!i || busy}
                  onClick={() => arrange([photos[i], ...photos.filter((_, n) => n !== i)])}
                >
                  <Star fill={i === 0 ? 'currentColor' : 'none'} />
                </IconButton>
                <IconButton
                  label={'Quitar foto ' + (i + 1)}
                  disabled={busy}
                  onClick={() => {
                    report('');
                    arrange(photos.filter((_, n) => n !== i));
                  }}
                >
                  <Trash2 />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
        {problem && (
          <p role="alert" className="error">
            {problem}
          </p>
        )}
        {!photos.length && <small>Agrega una imagen de portada para guardar.</small>}
        <div className="flags">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={p.featured}
              onChange={(e) => set({ ...p, featured: e.target.checked })}
            />
            Destacado
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={p.isNew}
              onChange={(e) => set({ ...p, isNew: e.target.checked })}
            />
            Nuevo
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={p.active}
              onChange={(e) => set({ ...p, active: e.target.checked })}
            />
            Visible en la tienda
          </label>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="spread">
          <button type="button" className="link" onClick={close} disabled={busy}>
            Cancelar
          </button>
          <button className="primary" disabled={busy || !photos.length}>
            <Check size={18} />
            {busy ? 'Guardando…' : 'Guardar producto'}
          </button>
        </div>
      </form>
    </Modal>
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
        <div className="spread" key={i.id}>
          <span>
            {i.qty} × {i.name} · {i.color}
          </span>
          {money(i.qty * i.price)}
        </div>
      ))}
      <div className="spread">
        <b>{money(o.total)}</b>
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
  const [q, search] = useState(''),
    [filter, select] = useState('Todos'),
    [editor, edit] = useState(),
    [cancel, ask] = useState(null);
  useEffect(() => {
    document.title = 'Administración · VYRA';
    run(null, true);
  }, []);
  async function run(action, initial = false) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      if (action) await action();
      set(await request('admin'));
      edit(null);
      ask(null);
    } catch (e) {
      if (e.status === 401 || initial) {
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
    run(async () => {
      if (photos) {
        const paths = [];
        for (const photo of photos)
          paths.push(
            typeof photo === 'string' ? photo : (await request('admin/image', photo)).image,
          );
        p.image = paths[0];
        p.gallery = paths.slice(1);
      }
      await request('admin/products', p);
    });
  }
  function change(id, status) {
    if (status === 'Cancelado' && !cancel) {
      warn('');
      ask(id);
      return;
    }
    run(() => request('admin/orders/' + id, { status }, 'PATCH'));
  }
  const products = data?.products || [],
    orders = data?.orders || [];
  const low = (p) => p.active && p.stock <= 3;
  const pending = (o) => ['Pendiente', 'Preparando'].includes(o.status);
  const inventory = tab === 'Productos';
  function switchTab(t, f = 'Todos') {
    choose(t);
    select(f);
    search('');
    warn('');
  }
  function close() {
    if (!busy) {
      warn('');
      edit(null);
      ask(null);
    }
  }
  const results = inventory
    ? products.filter(
        (p) =>
          normalize([p.brand, p.name, p.color, p.category].join(' ')).includes(normalize(q)) &&
          (filter === 'Todos' ||
            (filter === 'Stock bajo' ? low(p) : filter === 'Ocultos' ? !p.active : p.active)),
      )
    : orders.filter(
        (o) =>
          normalize('#' + o.id + ' ' + o.alias).includes(normalize(q)) &&
          (filter === 'Todos' || (filter === 'Abiertos' ? pending(o) : o.status === filter)),
      );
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
          <label>
            Contraseña
            <input required type="password" name="password" autoComplete="current-password" />
          </label>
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
          <div className="ops">
            <a className="link" href="/" target="_blank" rel="noreferrer">
              Ver tienda <ArrowUpRight size={17} />
            </a>
            <IconButton label="Actualizar" onClick={() => run()} disabled={busy}>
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
        <h1>Administración</h1>
        <div className="stats">
          <button onClick={() => switchTab('Productos')}>
            Productos <b>{products.length}</b>
          </button>
          <button onClick={() => switchTab('Productos', 'Stock bajo')}>
            Stock bajo <b>{products.filter(low).length}</b>
          </button>
          <button onClick={() => switchTab('Pedidos', 'Abiertos')}>
            Pedidos abiertos <b>{orders.filter(pending).length}</b>
          </button>
        </div>
        <div className="spread tabs">
          <div className="ops">
            {['Productos', 'Pedidos'].map((t) => (
              <button aria-pressed={t === tab} key={t} onClick={() => switchTab(t)}>
                {t}
              </button>
            ))}
          </div>
          {inventory && (
            <button
              className="primary"
              onClick={() => {
                warn('');
                edit(blank);
              }}
            >
              <Plus size={18} />
              Nuevo producto
            </button>
          )}
        </div>
        <div className="spread toolbar">
          <input
            type="search"
            aria-label="Buscar"
            value={q}
            placeholder={
              inventory ? 'Buscar marca, modelo, color o formato' : 'Buscar número o alias'
            }
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Filtrar" value={filter} onChange={(e) => select(e.target.value)}>
            {(inventory
              ? ['Todos', 'Visibles', 'Stock bajo', 'Ocultos']
              : ['Todos', 'Abiertos', 'Pendiente', 'Preparando', 'Entregado', 'Cancelado']
            ).map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        {!editor && !cancel && alert}
        {!results.length ? (
          <div className="empty">
            {inventory ? 'Sin productos para mostrar.' : 'Sin pedidos para mostrar.'}
          </div>
        ) : inventory ? (
          <div className="inventory">
            {results.map((p) => (
              <div className="stockrow" key={p.id}>
                <img src={p.image} alt="" />
                <div className="productname">
                  <b>
                    {p.brand} {p.name}
                  </b>
                  <small>
                    {p.category} · {p.color}
                  </small>
                </div>
                <b className="cost">{money(p.price)}</b>
                <span className={low(p) ? 'low' : ''}>{p.stock} uds.</span>
                <div className="ops">
                  <IconButton
                    disabled={busy}
                    label={(p.active ? 'Ocultar ' : 'Mostrar ') + p.name}
                    onClick={() => save({ ...p, active: !p.active })}
                  >
                    {p.active ? <Eye /> : <EyeOff />}
                  </IconButton>
                  <IconButton
                    label={'Editar ' + p.name}
                    onClick={() => {
                      warn('');
                      edit(p);
                    }}
                  >
                    <Pencil />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        ) : (
          results.map((o) => <Order key={o.id} o={o} busy={busy} change={change} />)
        )}
        {editor && <Editor initial={editor} close={close} save={save} busy={busy} error={error} />}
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
