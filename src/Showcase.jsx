import React, { useRef, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ArrowUp, Play, Pause, MapPin } from 'lucide-react';
import { IconButton, Logo, money, categories } from './shared';
import { label } from './Catalog';

const marks = { Apple: 'apple', Sony: 'sony', Beats: 'beats', JBL: 'jbl' };
export function BrandLogo({ brand }) {
  const key = Object.hasOwn(marks, brand) ? marks[brand] : null;
  return key ? (
    <img className={'mark mark-' + key} src={'/brands/' + key + '.svg'} alt={brand} />
  ) : (
    <strong>{brand}</strong>
  );
}

const campaigns = [
  {
    key: 'xm5',
    mobileCopy: (p) => 'Cancelación de ruido y hasta ' + p.hours + '\u00a0h de música.',
    headline: ['Tu música,', 'sin ruido'],
    copy: (p) => (
      <>
        <strong>{label(p)}</strong> con hasta {p.hours} horas de música y cancelación activa de
        ruido.
      </>
    ),
  },
  {
    key: 'pro',
    mobileCopy: () => 'Cambia entre cancelación de ruido y modo Ambiente.',
    headline: ['A tu ritmo,', 'a tu aire'],
    copy: (p) => (
      <>
        <strong>{p.name}</strong> de Apple. Alterna entre cancelación de ruido y modo Ambiente.
      </>
    ),
  },
  {
    key: 'j770',
    mobileCopy: (p) => 'Graves potentes y hasta ' + p.hours + '\u00a0h sin cancelación de ruido.',
    headline: ['Siente los', 'graves'],
    copy: (p) => (
      <>
        <strong>JBL Pure Bass.</strong> Hasta {p.hours} horas de música con la cancelación de ruido
        desactivada.
      </>
    ),
    art: '/brands/tune770.webp',
  },
  {
    key: 'mqtt3be',
    mobileCopy: () => 'Audio sin pérdida por USB-C en equipos compatibles.',
    headline: ['Escucha', 'cada detalle'],
    copy: (p) => (
      <>
        <strong>{label(p)}</strong> con audio sin pérdida por USB-C en dispositivos compatibles.
      </>
    ),
  },
];
export function campaignsFor(products) {
  return campaigns
    .map((c) => ({ ...c, p: products.find((p) => p.image === '/audio/' + c.key + '-1.webp') }))
    .filter((c) => c.p);
}
export function Hero({ products, open, blocked }) {
  const slides = campaignsFor(products);
  const [index, select] = useState(0);
  const [autoplay, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, see] = useState(!document.hidden);
  const [inFrame, observe] = useState(true);
  const [reading, read] = useState(false);
  const [dragging, drag] = useState(false);
  const touch = useRef(null),
    section = useRef(null);
  const n = slides.length;
  const current = n ? index % n : 0;
  const step = (by) => select((current + by + n) % n);
  const running = autoplay && visible && inFrame && !blocked && !reading && !dragging;
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => play(!media.matches);
    const visibility = () => see(!document.hidden);
    const observer = new IntersectionObserver((entries) => observe(entries[0].isIntersecting));
    if (section.current) observer.observe(section.current);
    media.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [n]);
  // The progress indicator doubles as the carousel clock, preserving the elapsed time on pause.
  if (!n) return null;
  return (
    <section
      ref={section}
      className="hero"
      aria-label="Productos destacados"
      aria-roledescription="carrusel"
      onFocus={(e) => {
        if (e.target.matches(':focus-visible') && !e.target.closest('.autoplay')) play(false);
      }}
      onPointerLeave={() => read(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          step(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      onTouchStart={(e) => {
        touch.current = e.touches[0];
        drag(true);
      }}
      onTouchCancel={() => drag(false)}
      onTouchEnd={(e) => {
        drag(false);
        const start = touch.current,
          end = e.changedTouches[0];
        if (!start) return;
        const dx = start.clientX - end.clientX;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(start.clientY - end.clientY))
          step(Math.sign(dx));
        touch.current = null;
      }}
    >
      {slides.map(({ key, p, headline, copy, mobileCopy, art }, i) => (
        <div
          key={key}
          className={'campaign tone-' + key + (i === current ? ' showing' : '')}
          inert={i !== current}
          aria-hidden={i !== current}
        >
          <div className="campaign-brand" aria-hidden="true">
            <BrandLogo brand={p.brand} />
          </div>
          <div className="heroart">
            <img
              src={art || p.image}
              alt={label(p) + ' en ' + p.color}
              fetchPriority={i ? 'low' : 'high'}
            />
          </div>
          <div className="wrap herowrap">
            <div className="herotext">
              <h1>
                {headline[0]} <br />
                {headline[1]}
                <span>.</span>
              </h1>
              <p className="campaign-copy">{copy(p)}</p>
              <p className="mobile-copy">
                <strong>{label(p)}</strong> · {mobileCopy(p)}
              </p>
              <div className="offer">
                <button
                  className="primary"
                  onClick={() => open(p)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') read(true);
                  }}
                  onPointerLeave={() => read(false)}
                >
                  <span className="model-link">Ver {p.name}</span>
                  <span className="product-link">Ver producto</span>
                  <ArrowUpRight size={19} />
                </button>
                <div className="campaign-price">
                  <strong>{money(p.price)}</strong>
                  {!!p.previous && <s>{money(p.previous)}</s>}
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
      {n > 1 && (
        <div className="wrap heroFoot">
          <div className="controls">
            <IconButton label="Anterior" onClick={() => step(-1)}>
              <ArrowLeft />
            </IconButton>
            <IconButton label="Siguiente" onClick={() => step(1)}>
              <ArrowRight />
            </IconButton>
            <span>0{current + 1}</span>
            <div className="track">
              {slides.map(({ p }, i) => (
                <button
                  key={p.id}
                  aria-label={'Mostrar ' + p.name}
                  aria-pressed={i === current}
                  onClick={() => select(i)}
                >
                  {i === current && (
                    <i
                      className={running ? 'playing' : ''}
                      onAnimationEnd={() => {
                        if (running) step(1);
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
            <span>0{n}</span>
            <IconButton
              className="autoplay"
              label={autoplay ? 'Pausar carrusel' : 'Reproducir carrusel'}
              onClick={() => play(!autoplay)}
            >
              {autoplay ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </IconButton>
          </div>
        </div>
      )}
    </section>
  );
}

export function BrandStrip({ brands, browse }) {
  return (
    <section className="wrap brands" aria-label="Comprar por marca">
      {brands.map((b) => (
        <button key={b} aria-label={'Ver productos de ' + b} onClick={() => browse('Todos', b)}>
          <BrandLogo brand={b} />
        </button>
      ))}
    </section>
  );
}

export function StoreFooter({ browse, brands, show }) {
  return (
    <footer className="shopfooter">
      <div className="wrap">
        <div className="footgrid">
          <div className="footidentity">
            <Logo />
            <p>Audífonos para escuchar música, concentrarte y entrenar.</p>
            <span>
              <MapPin size={16} /> Chile · CLP
            </span>
          </div>
          <div>
            <h3>Audífonos</h3>
            {categories.map((c) => (
              <button key={c} onClick={() => browse(c)}>
                {c}
              </button>
            ))}
          </div>
          <div>
            <h3>Marcas</h3>
            {brands.map((b) => (
              <button key={b} onClick={() => browse('Todos', b)}>
                {b}
              </button>
            ))}
          </div>
          <div className="footshopping">
            <h3>Tu compra</h3>
            <button onClick={() => browse()}>Todo el catálogo</button>
            <button onClick={() => show('favorites')}>Mis favoritos</button>
            <button onClick={() => show('bag')}>Mi bolsa</button>
            <button onClick={() => show('about')}>Preguntas frecuentes</button>
          </div>
          <IconButton
            label="Volver arriba"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }
          >
            <ArrowUp size={20} />
          </IconButton>
        </div>
        <div className="footnote">
          <span>© {new Date().getFullYear()} VYRA</span>
          <span>Tienda de demostración · Sin pagos ni envíos reales</span>
          <a href="/admin">
            Administración <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
