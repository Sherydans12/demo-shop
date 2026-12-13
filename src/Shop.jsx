import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Heart,
  ShoppingBag,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Menu,
  Plus,
  Minus,
  Trash2,
  Check,
  Headphones,
  BatteryFull,
  AudioLines,
  ArrowUp,
  SlidersHorizontal,
} from 'lucide-react';
import { request, Logo, money, normalize, IconButton, Modal, useSaved, categories } from './shared';
import './shop.css';

function Hero({ products, open }) {
  const [index, setIndex] = useState(0);
  const touch = useRef();
  const slides = products.filter(
    (p) =>
      p.name.length < 18 &&
      p.feature.length < 36 &&
      p.id <= 3 &&
      p.image === '/photos/' + p.id + '.webp',
  );
  if (!slides.length) return null;
  const current = index % slides.length,
    p = slides[current];
  const step = (n) => setIndex((current + n + slides.length) % slides.length);
  const headlines = [
    ['Tu música,', 'sin ruido'],
    ['Tu ritmo,', 'sin cables'],
    ['Escucha', 'cada detalle'],
  ];
  const [first, last] = headlines[p.id - 1];
  return (
    <section
      aria-label="Productos destacados"
      className={'hero slide' + p.id}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const d = touch.current - e.changedTouches[0].clientX;
        if (Math.abs(d) > 60) step(Math.sign(d));
      }}
    >
      <picture key={p.id} className="subject">
        <source media="(max-width: 700px)" srcSet={'/photos/mobile-' + p.id + '.webp'} />
        <img
          src={'/photos/hero-' + p.id + '.webp'}
          alt={'VYRA ' + p.name + ' en ' + p.color}
          fetchPriority="high"
        />
      </picture>
      <div className="wrap herowrap">
        <div key={p.id} className="herotext" aria-live="polite">
          <h1>
            {first}
            <br />
            {last}
            <span>.</span>
          </h1>
          <p>
            <strong>VYRA {p.name}</strong> con {p.feature.toLocaleLowerCase('es')} y hasta {p.hours}{' '}
            horas de batería.
          </p>
          <button className="primary" onClick={() => open(p)}>
            Descubrir {p.name} <ArrowUpRight size={20} />
          </button>
        </div>
        {slides.length > 1 && (
          <div className="controls">
            <IconButton label="Anterior" onClick={() => step(-1)}>
              <ArrowLeft />
            </IconButton>
            <IconButton label="Siguiente" onClick={() => step(1)}>
              <ArrowRight />
            </IconButton>
            <span>0{current + 1}</span>
            <div className="track">
              {slides.map((s, i) => (
                <button
                  aria-label={'Mostrar ' + s.name}
                  aria-pressed={current === i}
                  onClick={() => setIndex(i)}
                  key={s.id}
                />
              ))}
            </div>
            <span>0{slides.length}</span>
          </div>
        )}
      </div>
    </section>
  );
}
function Price({ p }) {
  return (
    <div className="price">
      {money(p.price)} {!!p.previous && <s>{money(p.previous)}</s>}
    </div>
  );
}
function Qty({ qty, set, max }) {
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
function Help() {
  return (
    <>
      <p>
        VYRA es una marca ficticia de audífonos para la música, el trabajo y el deporte. Este sitio
        permite probar una compra completa sin realizar pagos.
      </p>
      {[
        [
          '¿Qué formato me conviene?',
          'Los over-ear rodean el oído y ayudan a aislar el ruido. Los on-ear se apoyan sobre la oreja y ocupan menos espacio. Los in-ear caben en el bolsillo. Para entrenar, prueba los modelos con gancho.',
        ],
        [
          '¿Qué incluye el precio?',
          'Los precios son de ejemplo y se muestran en pesos chilenos. La demo no calcula envíos ni genera cobros.',
        ],
        [
          '¿Cómo pruebo un pedido?',
          'Agrega productos a la bolsa y confirma con un alias ficticio. El pedido aparecerá en el panel y se descontarán las unidades del inventario de prueba. No habrá despacho.',
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}
export default function Shop() {
  const [products, setProducts] = useState(null),
    [error, setError] = useState(''),
    [panel, show] = useState(''),
    [menu, toggle] = useState(false);
  const [saved, save] = useSaved('vyra.saved', []),
    [cart, update] = useSaved('vyra.cart', {});
  const [filter, choose] = useState(''),
    [query, search] = useState(''),
    [sort, order] = useState('default');
  const [selected, select] = useState(null),
    [amount, count] = useState(1),
    [busy, wait] = useState(false),
    [receipt, confirm] = useState(null);
  const [notice, warn] = useState('');
  const list = useRef(),
    nav = useRef(),
    token = useRef();
  async function refresh() {
    try {
      setProducts(await request('products'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    refresh();
    const hide = (e) => {
      if (!nav.current?.contains(e.target) || e.key === 'Escape') toggle(false);
    };
    document.addEventListener('pointerdown', hide);
    document.addEventListener('keydown', hide);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('keydown', hide);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const all = products || [],
    product = all.find((p) => p.id === selected);
  const open = (p) => {
    select(p.id);
    count(1);
    show('product');
  };
  const close = () => {
    if (!busy) {
      show('');
      warn('');
    }
  };
  const cartItems = all.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const units = cartItems.reduce((n, p) => n + p.qty, 0);
  const total = cartItems.reduce((n, p) => n + p.price * p.qty, 0);
  const invalid = cartItems.some((p) => p.stock < p.qty);
  const setQty = (p, n) => {
    update((c) => ({ ...c, [p.id]: n }));
    token.current = null;
    warn('');
  };
  const add = (p, n = 1) => {
    setQty(p, Math.min(99, (cart[p.id] || 0) + n));
    show('bag');
  };
  const like = (p) =>
    save((s) => (s.includes(p.id) ? s.filter((id) => id !== p.id) : [...s, p.id]));
  const heart = (p) => (
    <IconButton
      className="heart"
      label={(saved.includes(p.id) ? 'Quitar de favoritos ' : 'Guardar en favoritos ') + p.name}
      aria-pressed={saved.includes(p.id)}
      onClick={() => like(p)}
    >
      <Heart />
    </IconButton>
  );
  const browse = (type = 'Todos') => {
    toggle(false);
    close();
    choose(type);
    order('default');
    search('');
    requestAnimationFrame(() =>
      list.current?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }),
    );
  };
  const featured = all.filter((p) => p.featured);
  const match = (p) =>
    normalize(['Vyra', p.name, p.category, p.color, p.feature].join(' ')).includes(
      normalize(query),
    );
  let shown = all.filter(
    (p) =>
      !filter || filter === 'Todos' || (filter === 'Ofertas' ? p.previous : p.category === filter),
  );
  if (!filter && featured.length) shown = featured;
  if (sort === 'low') shown.sort((a, b) => a.price - b.price);
  if (sort === 'high') shown.sort((a, b) => b.price - a.price);
  const menuItems = (
    <>
      {['Todos', ...categories].map((c) => (
        <button key={c} onClick={() => browse(c)}>
          {c === 'Todos' ? 'Ver todos' : c}
        </button>
      ))}
    </>
  );
  const found = panel === 'favorites' ? all.filter((p) => saved.includes(p.id)) : all.filter(match);
  async function checkout(e) {
    e.preventDefault();
    if (busy || !units || invalid) return;
    wait(true);
    warn('');
    token.current ??= crypto.randomUUID();
    try {
      const data = await request('orders', {
        alias: new FormData(e.currentTarget).get('alias'),
        token: token.current,
        items: cartItems.map(({ id, price, qty }) => ({ id, price, qty })),
      });
      confirm(data);
      update({});
      token.current = null;
      show('done');
      await refresh();
    } catch (e) {
      warn(e.message);
      if (e.status === 409) {
        show('bag');
        await refresh();
      }
    } finally {
      wait(false);
    }
  }
  const titles = {
    menu: 'Menú',
    product: 'VYRA ' + (product?.name || ''),
    bag: 'Tu bolsa (' + units + ')',
    favorites: 'Favoritos',
    search: 'Buscar audífonos',
    checkout: 'Finalizar compra',
    done: 'Pedido confirmado',
    about: 'Acerca de VYRA',
  };
  return (
    <>
      <header>
        <div className="wrap top">
          <IconButton className="mobilemenu" label="Abrir menú" onClick={() => show('menu')}>
            <Menu />
          </IconButton>
          <Logo />
          <nav>
            <a className={!filter ? 'active' : ''} href="/">
              Inicio
            </a>
            <div ref={nav} className="navdrop">
              <button
                aria-expanded={menu}
                className={filter && filter !== 'Ofertas' ? 'active' : ''}
                onClick={() => toggle(!menu)}
              >
                Audífonos <ChevronDown size={15} />
              </button>
              {menu && <div className="dropdown">{menuItems}</div>}
            </div>
            <button
              className={filter === 'Ofertas' ? 'active' : ''}
              onClick={() => browse('Ofertas')}
            >
              Ofertas
            </button>
            <button onClick={() => show('about')}>Nosotros</button>
          </nav>
          <div className="actions">
            <IconButton
              label="Buscar"
              onClick={() => {
                search('');
                show('search');
              }}
            >
              <Search />
            </IconButton>
            <IconButton label="Favoritos" onClick={() => show('favorites')}>
              <Heart />
              {all.some((p) => saved.includes(p.id)) && <i />}
            </IconButton>
            <IconButton label={'Bolsa de compras, ' + units} onClick={() => show('bag')}>
              <ShoppingBag />
              {units > 0 && <em>{units}</em>}
            </IconButton>
          </div>
        </div>
      </header>
      <main>
        {products ? (
          <Hero products={all} open={open} />
        ) : (
          !error && <div className="loading">Cargando audífonos…</div>
        )}
        {error && (
          <div className="wrap error">
            {error} <button onClick={refresh}>Reintentar</button>
          </div>
        )}
        <section className="wrap catalog" ref={list}>
          <div className="spread sectiontitle">
            <h2>
              {filter === 'Todos'
                ? 'Todos los audífonos'
                : filter || (featured.length ? 'Destacados' : 'Audífonos')}
            </h2>
            {!filter ? (
              <button className="link" onClick={() => browse()}>
                Ver todos <ArrowRight size={19} />
              </button>
            ) : (
              <button className="link" onClick={() => browse('')}>
                Destacados <ArrowRight size={19} />
              </button>
            )}
          </div>
          {filter && (
            <div className="spread filters">
              <div>
                {['Todos', ...categories, 'Ofertas'].map((c) => (
                  <button key={c} aria-pressed={c === filter} onClick={() => browse(c)}>
                    {c}
                  </button>
                ))}
              </div>
              <label>
                <SlidersHorizontal size={16} />
                <select
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                  aria-label="Ordenar productos"
                >
                  <option value="default">Recomendados</option>
                  <option value="low">Menor precio</option>
                  <option value="high">Mayor precio</option>
                </select>
              </label>
            </div>
          )}
          <div className="grid">
            {shown.map((p) => (
              <article key={p.id}>
                <div className="tile">
                  <button className="photo" onClick={() => open(p)} aria-label={'Ver ' + p.name}>
                    <img src={p.image} alt={p.name + ' ' + p.color} />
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
                    <h3>VYRA {p.name}</h3>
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
          {products && !shown.length && (
            <div className="empty">
              No hay audífonos disponibles en esta sección.{' '}
              <button className="link" onClick={() => browse()}>
                Ver todos <ArrowRight />
              </button>
            </div>
          )}
        </section>
      </main>
      <footer>
        <div className="wrap spread">
          <Logo />
          <button onClick={() => show('about')}>Ayuda</button>
          <a href="/admin">Administración</a>
          <span>Demo · Precios en CLP · Sin cobros reales</span>
          <IconButton label="Volver arriba" onClick={() => scrollTo({ top: 0 })}>
            <ArrowUp />
          </IconButton>
        </div>
      </footer>
      {panel && (
        <Modal
          key={panel}
          title={titles[panel]}
          onClose={close}
          kind={panel === 'product' ? 'detail' : 'drawer'}
        >
          {panel === 'menu' && (
            <div className="mobilelinks">
              <a href="/">Inicio</a>
              {menuItems}
              <button onClick={() => browse('Ofertas')}>Ofertas</button>
              <button onClick={() => show('about')}>Nosotros</button>
            </div>
          )}
          {panel === 'about' && <Help />}
          {panel === 'product' &&
            (product ? (
              <div className="detailgrid">
                <div className="tile">
                  <img src={product.image} alt={product.color} />
                  {heart(product)}
                </div>
                <div>
                  <small>
                    {product.category} · {product.color}
                  </small>
                  <Price p={product} />
                  <p>{product.description}</p>
                  <ul>
                    <li>
                      <AudioLines />
                      {product.feature}
                    </li>
                    <li>
                      <BatteryFull />
                      Hasta {product.hours} h de batería
                    </li>
                    <li>
                      <Headphones />
                      {product.stock ? product.stock + ' unidades disponibles' : 'Agotado'}
                    </li>
                  </ul>
                  <div className="buy">
                    {Math.min(99, product.stock) > (cart[product.id] || 0) ? (
                      <>
                        <Qty
                          qty={amount}
                          set={count}
                          max={Math.min(99, product.stock) - (cart[product.id] || 0)}
                        />
                        <button
                          className="primary"
                          disabled={amount + (cart[product.id] || 0) > product.stock}
                          onClick={() => add(product, amount)}
                        >
                          Agregar a la bolsa <ShoppingBag size={18} />
                        </button>
                      </>
                    ) : (
                      <button
                        className="primary"
                        disabled={!product.stock}
                        onClick={() => show('bag')}
                      >
                        {product.stock ? 'Ver bolsa' : 'Sin stock'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p>Este producto ya no está disponible.</p>
            ))}
          {['search', 'favorites'].includes(panel) && (
            <>
              {panel === 'search' && (
                <input
                  autoFocus
                  type="search"
                  placeholder="Buscar por modelo, formato o color"
                  aria-label="Buscar por modelo, formato o color"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {found.map((p) => (
                <div key={p.id} className="item">
                  <button className="rowproduct" onClick={() => open(p)}>
                    <img src={p.image} alt="" />
                    <div>
                      <b>VYRA {p.name}</b>
                      <small>
                        {p.category} · {p.color}
                      </small>
                      <Price p={p} />
                    </div>
                  </button>
                  {heart(p)}
                </div>
              ))}
              {!found.length && (
                <div className="empty">
                  {panel === 'search'
                    ? 'No encontramos ese modelo. Prueba otro nombre.'
                    : 'Guarda tus modelos favoritos con el corazón.'}
                  <button className="link" onClick={() => browse()}>
                    Ver catálogo <ArrowRight />
                  </button>
                </div>
              )}
            </>
          )}
          {['bag', 'checkout'].includes(panel) && (
            <>
              {!units ? (
                <div className="empty">
                  <ShoppingBag />
                  Tu bolsa está vacía.
                  <button className="primary" onClick={() => browse()}>
                    Ver audífonos <ArrowRight />
                  </button>
                </div>
              ) : (
                <>
                  {cartItems.map((p) => (
                    <div className="item" key={p.id}>
                      <img src={p.image} alt="" />
                      <div className="grow">
                        <b>
                          {p.name} · {p.color}
                        </b>
                        <small>
                          {p.qty} × {money(p.price)}
                        </small>
                        {panel === 'bag' && (
                          <Qty qty={p.qty} max={p.stock} set={(n) => setQty(p, n)} />
                        )}
                        {p.qty > p.stock && (
                          <small className="error">Stock disponible {p.stock}</small>
                        )}
                      </div>
                      <div className="end">
                        {money(p.price * p.qty)}
                        {panel === 'bag' && (
                          <IconButton label={'Eliminar ' + p.name} onClick={() => setQty(p, 0)}>
                            <Trash2 size={17} />
                          </IconButton>
                        )}
                      </div>
                    </div>
                  ))}
                  <h3 className="spread total">
                    Total <span>{money(total)}</span>
                  </h3>
                  <p>Compra simulada. No se realizarán cobros ni envíos.</p>
                  {panel === 'bag' ? (
                    <>
                      <button
                        className="primary wide"
                        disabled={invalid}
                        onClick={() => {
                          warn('');
                          show('checkout');
                        }}
                      >
                        Finalizar compra <ArrowRight />
                      </button>
                      <button className="link center" onClick={close}>
                        Seguir comprando
                      </button>
                    </>
                  ) : (
                    <form onSubmit={checkout}>
                      <label>
                        Alias de prueba
                        <input
                          required
                          minLength={2}
                          maxLength={40}
                          name="alias"
                          placeholder="Ej. Oyente 01"
                          autoComplete="off"
                        />
                      </label>
                      <button className="primary wide" disabled={busy || invalid}>
                        {busy ? 'Enviando…' : 'Confirmar pedido de prueba'}
                        <Check />
                      </button>
                      <button
                        className="link center"
                        type="button"
                        disabled={busy}
                        onClick={() => show('bag')}
                      >
                        Volver a la bolsa
                      </button>
                    </form>
                  )}
                </>
              )}
              {notice && (
                <p role="alert" className="error">
                  {notice}
                </p>
              )}
            </>
          )}
          {panel === 'done' && (
            <div className="empty">
              <Check />
              <h3>Pedido #{receipt.id}</h3>
              <p>
                Se registró tu pedido de prueba por {money(receipt.total)}. No se realizó ningún
                cobro.
              </p>
              <button className="primary" onClick={close}>
                Volver a la tienda
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
