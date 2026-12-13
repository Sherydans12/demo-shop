import React, { useState } from 'react';
import {
  Heart,
  Monitor,
  ArrowUpRight,
  EyeOff,
  Images,
  Pencil,
  Star,
  PanelsTopLeft,
} from 'lucide-react';
import { Buy, Grid, ProductPage, pathFor } from './Catalog';
import { Hero, campaignsFor } from './Showcase';
import { Modal } from './shared';

function heart() {
  return (
    <span className="icon heart">
      <Heart />
    </span>
  );
}

function Card({ p, open }) {
  return (
    <div className="sample">
      <div inert>
        <Grid items={[p]} heart={heart} cart={{}} />
      </div>
      <button type="button" aria-label={'Previsualizar ' + p.name} onClick={open} />
    </div>
  );
}

function Detail({ p, close }) {
  return (
    <Modal kind="sampledetail" title="Vista previa de la ficha" onClose={close}>
      <ProductPage
        p={p}
        preview
        all={[]}
        grid={{ heart }}
        buy={() => <Buy product={p} preview />}
      />
    </Modal>
  );
}

function placement(p, products) {
  if (!p.active) return 'Oculto. Solo lo puedes ver en el panel.';
  const list = p.id ? products.map((item) => (item.id === p.id ? p : item)) : [...products, p];
  const visible = list.filter((item) => item.active);
  const more = visible.filter((item) => !item.featured);
  const section = p.featured
    ? 'Destacados'
    : more.length === visible.length
      ? 'Audífonos'
      : more.indexOf(p) >= 8
        ? 'Más para explorar (al expandir)'
        : 'Más para explorar';
  return [
    'Catálogo',
    section,
    campaignsFor(visible).some((c) => c.p === p) && 'Banner principal',
    p.previous > 0 && 'Ofertas',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function Preview({ p, products, draft = false }) {
  const [detail, show] = useState(false);
  return (
    <aside className="shoppreview">
      <div className="spread">
        <h3>
          <Monitor size={18} />
          {draft ? 'Vista previa' : 'Vista en tienda'}
        </h3>
        {p.active && !draft && (
          <a href={pathFor(p)} target="_blank" rel="noreferrer" className="link">
            Abrir <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      {p.image ? (
        <Card p={p} open={() => show(true)} />
      ) : (
        <div className="noimage">
          <Images />
          Agrega la foto de portada
        </div>
      )}
      <button
        type="button"
        className="secondary wide"
        disabled={!p.image}
        onClick={() => show(true)}
      >
        <Images size={17} />
        Ver ficha completa
      </button>
      <div className="location">
        {p.active ? <PanelsTopLeft size={17} /> : <EyeOff size={17} />}
        <div>
          <b>{draft ? 'Dónde aparecerá' : 'Dónde aparece'}</b>
          <small>{placement(p, products)}</small>
        </div>
      </div>
      {detail && <Detail p={p} close={() => show(false)} />}
    </aside>
  );
}

export function Storefront({ products, edit, busy, save }) {
  const [detail, show] = useState();
  const visible = products.filter((p) => p.active);
  const campaigns = campaignsFor(visible);
  const featured = visible.filter((p) => p.featured);
  const rest = visible.filter((p) => !p.featured);
  if (!visible.length)
    return <div className="empty">Activa la visibilidad de un producto para verlo aquí.</div>;
  return (
    <div className="storefront">
      <h2>Banner principal</h2>
      <p>
        {campaigns.length
          ? 'El carrusel usa las fotos de portada originales de los modelos en campaña. Selecciona un banner para revisar su ficha.'
          : 'No hay campañas visibles con su foto de portada original.'}
      </p>
      <Hero products={visible} open={show} blocked={!!detail} />
      {[
        [featured.length ? 'Destacados' : 'Audífonos', featured.length ? featured : visible],
        ['Más para explorar', featured.length ? rest : []],
      ].map(
        ([name, items]) =>
          items.length > 0 && (
            <section key={name}>
              <h2>{name}</h2>
              <p>
                {name === 'Más para explorar'
                  ? 'La tienda muestra los primeros ocho modelos y permite expandir el resto.'
                  : 'Usa la estrella para elegir qué productos aparecen primero en el inicio.'}
              </p>
              <div className="grid">
                {items.map((p) => (
                  <div key={p.id}>
                    <Card p={p} open={() => show(p)} />
                    <div className="spread">
                      <button className="link" disabled={busy} onClick={() => edit(p)}>
                        <Pencil size={16} />
                        Editar
                      </button>
                      <button
                        className="link"
                        disabled={busy}
                        aria-pressed={p.featured}
                        aria-label={(p.featured ? 'Quitar de destacados ' : 'Destacar ') + p.name}
                        onClick={() => save({ ...p, featured: !p.featured })}
                      >
                        <Star size={16} fill={p.featured ? 'currentColor' : 'none'} />
                        {p.featured ? 'Destacado' : 'Destacar'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ),
      )}
      {detail && <Detail p={detail} close={() => show(null)} />}
    </div>
  );
}
