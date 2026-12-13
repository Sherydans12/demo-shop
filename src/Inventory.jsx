import React, { useState } from 'react';
import {
  EyeOff,
  Eye,
  Pencil,
  Star,
  Search,
  CircleAlert,
  PackageX,
  Boxes,
  BadgePercent,
  Download,
  Plus,
  Monitor,
  ArrowDownUp,
  MousePointerClick,
  ChevronRight,
} from 'lucide-react';
import { IconButton, money, normalize, Modal } from './shared';
import { Preview } from './AdminPreview';
import { label } from './Catalog';
import { blank } from './Editor';

const filters = [
  ['Todos', Boxes, () => true],
  ['Stock bajo', CircleAlert, (p) => p.stock > 0 && p.stock <= 3],
  ['Agotados', PackageX, (p) => !p.stock],
  ['Ocultos', EyeOff, (p) => !p.active],
  ['Destacados', Star, (p) => p.featured],
  ['En oferta', BadgePercent, (p) => p.previous > 0],
  ['Visibles', Eye, (p) => p.active],
];
const sorting = {
  'Por defecto': null,
  'Menor stock': (a, b) => a.stock - b.stock,
  'Mayor stock': (a, b) => b.stock - a.stock,
  'Menor precio': (a, b) => a.price - b.price,
  'Mayor precio': (a, b) => b.price - a.price,
  'Marca A-Z': (a, b) => label(a).localeCompare(label(b), 'es'),
};

function download(rows) {
  const lines = [
    [
      'Marca',
      'Modelo',
      'Color',
      'Formato',
      'Precio CLP',
      'Precio anterior CLP',
      'Stock',
      'Visible',
      'Destacado',
      'Nuevo',
    ],
    ...rows.map((p) => [
      p.brand,
      p.name,
      p.color,
      p.category,
      p.price,
      p.previous || '',
      p.stock,
      ...[p.active, p.featured, p.isNew].map((x) => (x ? 'Sí' : 'No')),
    ]),
  ];
  const cell = (v) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  const csv = lines.map((row) => row.map(cell).join(';')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'inventario-vyra.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function SearchBox({ q, search, placeholder }) {
  return (
    <div className="searchfield">
      <Search size={18} />
      <input
        type="search"
        aria-label="Buscar"
        value={q}
        placeholder={placeholder}
        onChange={(e) => search(e.target.value)}
      />
    </div>
  );
}

export function Inventory({ products, busy, save, edit, selected, select }) {
  const [q, search] = useState(''),
    [filter, choose] = useState(0),
    [brand, byBrand] = useState(''),
    [sort, order] = useState('Recomendado'),
    [preview, show] = useState(false);
  const matching = products.filter(
    (p) =>
      (!brand || p.brand === brand) &&
      normalize([label(p), p.color, p.category, p.usage, p.feature].join(' ')).includes(
        normalize(q),
      ),
  );
  const rows = matching.filter(filters[filter][2]);
  if (sorting[sort]) rows.sort(sorting[sort]);
  const current = rows.find((p) => p.id === selected) || rows[0];
  function reset() {
    search('');
    choose(0);
    byBrand('');
  }
  function inspect(p) {
    select(p.id);
    if (matchMedia('(max-width: 1040px)').matches) show(true);
  }
  return (
    <>
      <div className="spread admintitle">
        <div>
          <h1>Productos</h1>
          <small>
            {products.filter((p) => p.active).length} de {products.length} visibles ·{' '}
            {products.reduce((n, p) => n + p.stock, 0)} unidades en inventario
          </small>
        </div>
        <div className="ops">
          <button
            className="secondary"
            aria-label="Exportar CSV"
            title="Exportar los productos filtrados"
            disabled={!rows.length}
            onClick={() => download(rows)}
          >
            <Download size={17} />
            Exportar CSV
          </button>
          <button className="primary" disabled={busy} onClick={() => edit(blank)}>
            <Plus size={18} />
            Nuevo producto
          </button>
        </div>
      </div>
      <div className="workarea">
        <div className="inventory">
          <div className="toolbar">
            <SearchBox q={q} search={search} placeholder="Modelo, color o formato" />
            <select
              value={brand}
              aria-label="Filtrar por marca"
              onChange={(e) => byBrand(e.target.value)}
            >
              <option value="">Marcas</option>
              {[
                ...new Set(products.map((p) => p.brand)),
                ...(brand && !products.some((p) => p.brand === brand) ? [brand] : []),
              ]
                .sort()
                .map((b) => (
                  <option key={b}>{b}</option>
                ))}
            </select>
            <div className="sortfield">
              <ArrowDownUp size={16} />
              <select
                value={sort}
                aria-label="Ordenar inventario"
                onChange={(e) => order(e.target.value)}
              >
                {Object.keys(sorting).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>
            <div className="mobilefilter">
              <select
                aria-label="Filtrar inventario"
                value={filter}
                onChange={(e) => choose(Number(e.target.value))}
              >
                {filters.map(([name, , test], i) => (
                  <option key={name} value={i}>
                    {name} ({matching.filter(test).length})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="filterbar">
            {filters.map(([name, Icon, test], i) => (
              <button key={name} aria-pressed={filter === i} onClick={() => choose(i)}>
                <Icon size={15} />
                {name}
                <b>{matching.filter(test).length}</b>
              </button>
            ))}
          </div>
          <small className="quicktip">
            <MousePointerClick size={16} />
            Toca el precio o el stock para editarlo.
          </small>
          <div className="stockrow colnames">
            <span>Producto</span>
            <span>Precio</span>
            <span>Stock</span>
            <span>Tienda</span>
            <span>Editar</span>
          </div>
          {!rows.length && (
            <div className="empty">
              <Boxes />
              {products.length ? 'Sin resultados para estos filtros.' : 'Aún no hay productos.'}
              {products.length > 0 && (
                <button className="link" onClick={reset}>
                  Limpiar filtros
                </button>
              )}
            </div>
          )}
          {rows.map((p) => {
            const visibility = (p.active ? 'Ocultar ' : 'Mostrar ') + p.name;
            const quick = () => edit(p, true);
            return (
              <div key={p.id} className={'stockrow itemrow' + (current === p ? ' selected' : '')}>
                <button
                  className="productname"
                  onClick={() => inspect(p)}
                  aria-label={'Vista en tienda de ' + label(p)}
                  title="Ver tarjeta de la tienda"
                >
                  <img src={p.image} alt="" />
                  <span>
                    <b>
                      {label(p)}{' '}
                      {p.featured && <Star size={13} aria-label="Destacado" fill="currentColor" />}
                    </b>
                    <small>
                      {p.category} · {p.color}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
                <button
                  className="cost"
                  disabled={busy}
                  onClick={quick}
                  aria-label={'Cambiar precio de ' + p.name}
                  title="Editar precio y stock"
                >
                  {money(p.price)}
                  {!!p.previous && (
                    <small>
                      <s>{money(p.previous)}</s>
                    </small>
                  )}
                </button>
                <button
                  className={'units ' + (!p.stock ? 'sold' : p.stock <= 3 ? 'low' : '')}
                  disabled={busy}
                  onClick={quick}
                  aria-label={'Cambiar stock de ' + p.name}
                  title="Editar precio y stock"
                >
                  {p.stock === 0 ? 'Agotado' : p.stock + ' uds.'}
                  {p.stock > 0 && p.stock <= 3 && <CircleAlert size={14} aria-label="Stock bajo" />}
                </button>
                <button
                  className={'visibility' + (p.active ? '' : ' hiddenproduct')}
                  aria-label={visibility}
                  title={visibility}
                  onClick={() => save({ ...p, active: !p.active })}
                  disabled={busy}
                >
                  {p.active ? <Eye size={17} /> : <EyeOff size={17} />}
                  {p.active ? 'Visible' : 'Oculto'}
                </button>
                <IconButton
                  className="pencil"
                  label={'Editar ' + p.name}
                  onClick={() => edit(p)}
                  disabled={busy}
                >
                  <Pencil />
                </IconButton>
                <button
                  className="link inspect"
                  onClick={() => {
                    select(p.id);
                    show(true);
                  }}
                >
                  <Monitor size={15} />
                  Vista previa
                </button>
              </div>
            );
          })}
        </div>
        {current && <Preview p={current} products={products} />}
        {preview && current && (
          <Modal kind="mobilecard" title="Así se ve en la tienda" onClose={() => show(false)}>
            <Preview p={current} products={products} />
          </Modal>
        )}
      </div>
    </>
  );
}
