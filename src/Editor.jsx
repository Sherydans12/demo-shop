import React, { useEffect, useState } from 'react';
import {
  Star,
  Check,
  Minus,
  Plus,
  Trash2,
  Tags,
  AudioLines,
  Camera,
  Package,
  Eye,
  Sparkles,
  Store,
  Monitor,
  ArrowRight,
  ListChecks,
} from 'lucide-react';
import { IconButton, Modal, categories, money } from './shared';
import { Preview } from './AdminPreview';
import { campaignsFor } from './Showcase';
export const blank = {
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

export function Editor({ products, quick, initial, close, save, busy, error }) {
  const start = { ...initial, previous: initial.previous || '' };
  const [p, set] = useState(start),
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
    if (files.some((f) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type)))
      return report('Usa fotos en formato JPG, PNG o WebP.');
    report('');
    arrange([...photos, ...files]);
  }
  const input = (k) => ({
    required: true,
    value: p[k],
    onChange: (e) => set({ ...p, [k]: e.target.value }),
  });

  const [viewing, toggle] = useState(false);
  const [discard, confirm] = useState(false);
  const values = { ...p, stock: +p.stock, hours: +p.hours, price: +p.price, previous: +p.previous };
  const invalidPrice = values.previous > 0 && values.previous <= values.price;
  const draft = {
    ...values,
    brand: p.brand || 'Marca',
    name: p.name || 'Modelo',
    color: p.color || 'Color',
    previous: invalidPrice ? 0 : values.previous,
    image: previews[0],
    gallery: previews.slice(1),
  };
  const dirty =
    Object.keys(p).some((k) => String(p[k]) !== String(start[k])) ||
    photos.length !== (initial.image ? initial.gallery.length + 1 : 0) ||
    photos.some((file, i) => file !== [initial.image, ...initial.gallery][i]);
  const exit = () => {
    if (!busy) dirty ? confirm(true) : close();
  };
  const losesBanner =
    initial.active &&
    campaignsFor([initial]).length > 0 &&
    (!p.active || photos[0] !== initial.image);
  function submit(e) {
    e.preventDefault();
    if (!busy && photos.length && !invalidPrice) save(values, photos);
  }
  return (
    <Modal
      title={quick ? 'Precio y stock' : p.id ? 'Editar producto' : 'Nuevo producto'}
      onClose={exit}
      kind={'editor' + (quick ? ' compact' : '')}
    >
      <div className={'edlayout' + (viewing ? ' viewing' : '')}>
        <form id="productform" onSubmit={submit} onInvalidCapture={() => toggle(false)}>
          {quick ? (
            <div className="ops identity">
              <img src={initial.image} alt="" />
              <div>
                <b>
                  {p.brand} {p.name}
                </b>
                <small>{p.color}</small>
              </div>
            </div>
          ) : (
            <section>
              <h3>
                <Package />
                Información básica
              </h3>
              <div className="fields">
                <label>
                  Marca
                  <input {...input('brand')} maxLength={60} placeholder="Ej. Sony" />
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
              </div>
            </section>
          )}
          <section>
            <h3>
              <Tags />
              Precio e inventario
            </h3>
            <div className="fields">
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
                  placeholder="Sin oferta"
                />
              </label>
            </div>
            {invalidPrice ? (
              <small className="error" role="alert">
                El precio anterior debe ser mayor al actual. Déjalo vacío para quitar la oferta.
              </small>
            ) : (
              <small>Con un precio anterior mayor, la tienda calcula el descuento.</small>
            )}
            <div className="stepstock">
              <div>
                <label htmlFor="stock">Unidades</label>
                <small>
                  {!values.stock
                    ? 'Agotado. No se podrá comprar.'
                    : values.stock <= 3
                      ? 'Stock bajo (1 a 3)'
                      : 'Disponible'}
                </small>
              </div>
              <div>
                <IconButton
                  label="Restar una unidad"
                  disabled={values.stock <= 0}
                  onClick={() => set({ ...p, stock: values.stock - 1 })}
                >
                  <Minus />
                </IconButton>
                <input {...input('stock')} type="number" id="stock" min="0" max="9999" />
                <IconButton
                  label="Sumar una unidad"
                  disabled={values.stock >= 9999}
                  onClick={() => set({ ...p, stock: values.stock + 1 })}
                >
                  <Plus />
                </IconButton>
              </div>
            </div>
          </section>
          {quick && (
            <section className="changes">
              <h3>
                <ListChecks />
                Resumen del ajuste
              </h3>
              {[
                [
                  'Precio',
                  money(initial.price),
                  p.price === '' ? 'Falta precio' : money(values.price),
                ],
                [
                  'Precio anterior',
                  initial.previous ? money(initial.previous) : 'Sin oferta',
                  invalidPrice
                    ? 'Revisar'
                    : values.previous
                      ? money(values.previous)
                      : 'Sin oferta',
                ],
                [
                  'Stock',
                  initial.stock + ' uds.',
                  p.stock === '' ? 'Falta stock' : values.stock + ' uds.',
                ],
              ].map(([name, before, after]) => (
                <div key={name}>
                  <span>{name}</span>
                  <span>{before}</span>
                  <ArrowRight />
                  <b className={before === after ? '' : 'changed'}>{after}</b>
                </div>
              ))}
            </section>
          )}
          {!quick && (
            <>
              <section>
                <h3>
                  <Store />
                  Publicación
                </h3>
                {[
                  [
                    'active',
                    Eye,
                    'Visible en la tienda',
                    'Al ocultarlo, se retira del catálogo y del inicio.',
                  ],
                  ['featured', Star, 'Destacado', 'Se muestra en el primer grupo del inicio.'],
                  ['isNew', Sparkles, 'Nuevo', 'La oferta y el aviso de agotado tienen prioridad.'],
                ].map(([key, Icon, title, help]) => (
                  <label className="publish" key={key}>
                    <Icon size={18} />
                    <span>
                      {title}
                      <small>{help}</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={p[key]}
                      onChange={(e) => set({ ...p, [key]: e.target.checked })}
                    />
                  </label>
                ))}
              </section>
              <section>
                <h3>
                  <Camera />
                  Galería de fotos
                </h3>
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

                {photos.length > 1 && (
                  <small>La estrella marca la portada. Toca otra estrella para cambiarla.</small>
                )}
              </section>
              <section>
                <h3>
                  <AudioLines />
                  Ficha técnica
                </h3>
                <div className="fields">
                  <label>
                    Uso recomendado
                    <select {...input('usage')}>
                      {['Música', 'Trabajo', 'Deporte'].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Función principal
                    <input {...input('feature')} maxLength={60} placeholder="Ej. Modo ambiente" />
                  </label>
                  <label>
                    Batería en horas
                    <input {...input('hours')} type="number" min="0.5" step="0.5" max="500" />
                  </label>
                  <label>
                    Condición de batería
                    <input {...input('batteryNote')} maxLength={60} />
                  </label>
                </div>
                <label>
                  Más detalles
                  <input {...input('extras')} required={false} maxLength={180} />
                </label>
                <label>
                  Descripción
                  <textarea {...input('description')} maxLength={700} rows="3" />
                </label>
              </section>
            </>
          )}
        </form>
        <Preview draft p={draft} products={products} />
      </div>
      <div className="edfooter">
        {losesBanner && (
          <small className="low">
            Con este cambio se quitará el banner de este modelo del inicio.
          </small>
        )}
        {error && (
          <small role="alert" className="error">
            {error}
          </small>
        )}
        <div className="spread">
          <button className="link quit" onClick={exit} disabled={busy}>
            Cancelar
          </button>
          <button className="link mobilepreview" onClick={() => toggle(!viewing)}>
            <Monitor size={16} />
            {viewing ? 'Editar' : 'Vista previa'}
          </button>
          <button
            className="primary"
            form="productform"
            disabled={busy || !photos.length || invalidPrice}
          >
            <Check size={17} />
            {busy ? 'Guardando…' : 'Guardar producto'}
          </button>
        </div>
      </div>
      {discard && (
        <Modal title="¿Descartar los cambios?" onClose={() => confirm(false)}>
          <p>Los cambios de este producto todavía no se han guardado.</p>
          <div className="spread">
            <button className="link" onClick={() => confirm(false)}>
              Seguir editando
            </button>
            <button className="primary" onClick={close}>
              Descartar
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
