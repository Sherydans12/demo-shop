import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export const categories = ['Over-ear', 'In-ear', 'Deportivos', 'On-ear'];
export const money = (n) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(n);
export const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
export async function request(path, body, method = body ? 'POST' : 'GET') {
  const photo = body instanceof File;
  let response;
  try {
    response = await fetch('/api/' + path, {
      method,
      headers: body
        ? { 'X-Vyra': '1', 'Content-Type': photo ? body.type : 'application/json' }
        : {},
      body: photo ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('Sin conexión. Vuelve a intentarlo.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(new Error(data.error || 'No se pudo completar la solicitud.'), {
      status: response.status,
    });
  return data;
}
export function useSaved(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, set];
}
export function Logo() {
  return (
    <a className="logo" href="/" aria-label="VYRA, inicio">
      <svg viewBox="0 0 147 34" fill="currentColor" aria-hidden="true">
        <path d="M0 4h8l10 21 10-21h7L21 32h-7zM14 4h8l-4 9z" />
        <path
          fillRule="evenodd"
          d="M43 6h6.8l6.6 14.5L63 6h6.7L59 28h-5.5zm26.8 0h7.4l6 8.8L89.4 6h7.2L86.2 20.1V28H80v-7.9zM98 6h13c10 0 11.6 11.5 3.8 14.5l6 7.5H113l-5-6.8h-4V28h-6zm6 5.2v5h6.3c3.8 0 3.8-5 0-5z"
        />
        <path d="m115 28 10-22h5.7l10 22h-6.6L128 13.6 121.8 28z" transform="translate(5 0)" />
      </svg>
    </a>
  );
}
export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={'icon ' + className}
      {...props}
    >
      {children}
    </button>
  );
}
let modalCount = 0,
  originalOverflow = '';
export function Modal({ title, onClose, children, kind = '' }) {
  const dialog = useRef();
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    if (modalCount++ === 0) originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      if (--modalCount === 0) document.body.style.overflow = originalOverflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={kind}
      aria-label={title}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="modalbody">
        <div className="spread modalhead">
          <h2>{title}</h2>
          <IconButton label="Cerrar" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
