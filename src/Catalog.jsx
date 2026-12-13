import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ChevronRight,
  Maximize2,
  Plus,
  Minus,
  ShoppingBag,
} from 'lucide-react';
import { money, IconButton, Modal, normalize } from './shared';

export const label = (p) => p.brand + ' ' + p.name;
export const pathFor = (p) =>
  '/producto/' +
  p.id +
  '/' +
  normalize(label(p))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '');
export const duration = (p) => 'Hasta ' + p.hours.toLocaleString('es-CL') + ' h ' + p.batteryNote;
export function Qty({ qty, set, max }) {
  return (
    <div className="qty">
      <IconButton label="Restar unidad" onClick={() => set(qty - 1)} disabled={qty <= 1}>
        <Minus />
      </IconButton>
      <b>{qty}</b>
      <IconButton
        label="Sumar unidad"
        onClick={() => set(qty + 1)}
        disabled={qty >= Math.min(max, 99)}
      >
        <Plus />
      </IconButton>
    </div>
  );
}

export function Buy({ product, amount = 1, count, inCart = 0, add, showBag, preview = false }) {
  const remaining = Math.min(99, product.stock) - inCart;
  return (
    <div className="buy" inert={preview}>
      {remaining > 0 ? (
        <>
          <Qty qty={amount} set={count} max={remaining} />
          <button
            className="primary"
            disabled={amount > remaining}
            onClick={() => add(product, amount)}
          >
            Agregar a la bolsa <ShoppingBag size={18} />
          </button>
        </>
      ) : (
        <button className="primary" disabled={!product.stock} onClick={showBag}>
          {product.stock ? 'Ver bolsa' : 'Sin stock'}
        </button>
      )}
    </div>
  );
}
export function Price({ p }) {
  return (
    <div className="price">
      {money(p.price)}
      {!!p.previous && <s>{money(p.previous)}</s>}
    </div>
  );
}

export function Grid({ items, open, heart, cart, add }) {
  return (
    <div className="grid">
      {items.map((p) => (
        <article key={p.id}>
          <div className="tile">
            <button className="photo" onClick={() => open(p)} aria-label={'Ver ' + p.name}>
              <img loading="lazy" src={p.image} alt={label(p) + ' ' + p.color} />
            </button>
            {(!p.stock || p.previous > 0 || p.isNew) && (
              <b className={'tag ' + (p.previous && p.stock ? 'sale' : '')}>
                {!p.stock
                  ? 'Agotado'
                  : p.previous
                    ? '-' + Math.round(100 * (1 - p.price / p.previous)) + '%'
                    : 'Nuevo'}
              </b>
            )}
            {heart(p)}
          </div>
          <div className="spread productline">
            <button onClick={() => open(p)}>
              <small className="maker">{p.brand}</small>
              <h3>{p.name}</h3>
              <small>
                {p.category} · {p.color}
              </small>
            </button>
            <IconButton
              label={'Agregar ' + p.name}
              className="quick"
              disabled={Math.min(99, p.stock) <= (cart[p.id] || 0)}
              onClick={() => add(p)}
            >
              <Plus />
            </IconButton>
          </div>
          <Price p={p} />
        </article>
      ))}
    </div>
  );
}

const edits = [
  ['Música', 'Para tu música', '/audio/xm5-6.webp'],
  ['Trabajo', 'Para concentrarte', '/audio/mqtt3be-6.webp'],
  ['Deporte', 'Para entrenar', '/audio/mx743be-4.webp'],
];

export function HomeMore({ all, browse, grid, more, expand }) {
  const rest = all.filter((p) => !p.featured);
  return (
    <>
      <section className="wrap collection">
        <h2>¿Cómo escuchas?</h2>
        <div className="stories">
          {edits
            .filter(([use]) => all.some((p) => p.usage === use))
            .map(([use, title, photo]) => (
              <button key={use} onClick={() => browse(use)}>
                <img loading="lazy" src={photo} alt="" />
                <span>
                  {title}
                  <ArrowUpRight />
                </span>
              </button>
            ))}
        </div>
      </section>
      {rest.length > 0 && rest.length < all.length && (
        <section className="wrap collection">
          <div className="spread sectiontitle">
            <h2>Más para explorar</h2>
            <button className="link" onClick={() => browse()}>
              Ver todos <ArrowRight size={19} />
            </button>
          </div>
          <Grid items={more ? rest : rest.slice(0, 8)} {...grid} />
          {rest.length > 8 && (
            <button
              className="primary center more"
              aria-expanded={more}
              onClick={() => expand(!more)}
            >
              {more ? 'Mostrar menos' : 'Mostrar más modelos'}
              {!more && <Plus size={18} />}
            </button>
          )}
        </section>
      )}
      <section className="guide">
        <div className="wrap">
          <h2>Guía de compra</h2>
          <div>
            {[
              [
                '¿Qué formato me conviene?',
                'Los over-ear rodean la oreja y ayudan a aislarte. Los on-ear se apoyan sobre ella y ocupan menos espacio. Para llevarlos en un bolsillo elige in-ear, y para correr busca ganchos o aletas de sujeción.',
              ],
              [
                '¿Qué diferencia hay entre cancelación y modo ambiente?',
                'La cancelación activa usa micrófonos para reducir el ruido exterior. El modo ambiente deja pasar sonidos cercanos para que puedas conversar o escuchar avisos.',
              ],
              [
                '¿Cómo comparo las horas de batería?',
                'En cada ficha indicamos la autonomía máxima por carga y las condiciones de escucha. El estuche de algunos modelos ofrece cargas adicionales. El volumen y el uso de la cancelación pueden reducir la duración.',
              ],
              [
                '¿Puedo probar la compra?',
                'Sí. Agrega tus favoritos a la bolsa y confirma con un alias ficticio. Los precios y el stock son de demostración. No se hacen cobros ni envíos.',
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function Gallery({ p }) {
  const images = [p.image, ...p.gallery];
  const [idx, set] = useState(0),
    [zoom, enlarge] = useState(false);
  const [magnified, magnify] = useState(false);
  const i = idx % images.length;
  const touch = useRef();
  const step = (d) => {
    magnify(false);
    set((i + images.length + d) % images.length);
  };
  const frame = (expanded) => (
    <div
      className={'frame ' + (expanded ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const delta = touch.current - e.changedTouches[0].clientX;
        if (Math.abs(delta) > 50) step(Math.sign(delta));
      }}
    >
      <img
        className={(i === 0 ? 'cover ' : '') + (expanded && magnified ? 'enlarged' : '')}
        onClick={
          expanded
            ? (e) => {
                const bounds = e.currentTarget.parentElement.getBoundingClientRect();
                e.currentTarget.style.transformOrigin =
                  ((e.clientX - bounds.left) / bounds.width) * 100 +
                  '% ' +
                  ((e.clientY - bounds.top) / bounds.height) * 100 +
                  '%';
                magnify(!magnified);
              }
            : undefined
        }
        key={i}
        src={images[i]}
        alt={label(p) + ' en ' + p.color + ', vista ' + (i + 1) + ' de ' + images.length}
      />
      {!expanded && (
        <IconButton label="Ampliar imagen" onClick={() => enlarge(true)}>
          <Maximize2 size={18} />
        </IconButton>
      )}
      {images.length > 1 && (
        <div className="gallerynav">
          <IconButton label="Foto anterior" onClick={() => step(-1)}>
            <ArrowLeft />
          </IconButton>
          <span aria-live="polite">
            {i + 1} / {images.length}
          </span>
          <IconButton label="Foto siguiente" onClick={() => step(1)}>
            <ArrowRight />
          </IconButton>
        </div>
      )}
    </div>
  );
  return (
    <div className="gallery">
      {frame(false)}
      {images.length > 1 && (
        <div className="thumbnails">
          {images.map((src, j) => (
            <button
              key={j}
              aria-pressed={i === j}
              aria-label={'Ver foto ' + (j + 1)}
              onClick={() => set(j)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      {zoom && (
        <Modal
          kind="lightbox"
          title={label(p)}
          onClose={() => {
            magnify(false);
            enlarge(false);
          }}
        >
          {frame(true)}
        </Modal>
      )}
    </div>
  );
}
export function ProductPage({ p, all, browse, grid, buy, back, preview = false }) {
  if (!p)
    return (
      <div className="wrap empty">
        <h2>Producto no disponible</h2>
        <button className="link" onClick={() => browse()}>
          Ver catálogo <ArrowRight />
        </button>
      </div>
    );
  const related = all
    .filter((x) => x.id !== p.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  function score(x) {
    return 2 * (x.category === p.category) + (x.usage === p.usage) + (x.brand === p.brand);
  }
  return (
    <div className="wrap productpage">
      {!preview && (
        <div className="crumb">
          <button onClick={back}>
            <ArrowLeft size={16} /> Volver
          </button>
          <ChevronRight />
          <button onClick={() => browse(p.category)}>{p.category}</button>
          <ChevronRight />
          <span>{p.name}</span>
        </div>
      )}
      <div className="producthero">
        <Gallery p={p} />
        <section className="info">
          <div className="spread">
            {preview ? (
              <span className="link">{p.brand}</span>
            ) : (
              <button className="link" onClick={() => browse('Todos', p.brand)}>
                {p.brand} <ArrowUpRight size={16} />
              </button>
            )}
            {grid.heart(p)}
          </div>
          <h1>{p.name}</h1>
          <p>
            {p.category} · {p.color}
          </p>
          <Price p={p} />
          <p>{p.description}</p>
          <strong className="stock">
            {p.stock
              ? p.stock === 1
                ? 'Última unidad'
                : p.stock + ' unidades disponibles'
              : 'Agotado'}
          </strong>
          {buy(p)}
          <h3>Características</h3>
          <dl>
            {[
              ['Función principal', p.feature],
              ['Batería', duration(p)],
              ['Uso recomendado', p.usage],
              ['Más detalles', p.extras],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
        </section>
      </div>
      {related.length > 0 && (
        <section className="collection">
          <h2>También te puede gustar</h2>
          <Grid items={related} {...grid} />
        </section>
      )}
    </div>
  );
}
