import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/dm-sans';
import './base.css';
import Shop from './Shop';
const admin = location.pathname.replace(/\/$/, '') === '/admin';
const App = admin ? (await import('./Admin')).default : Shop;
createRoot(document.getElementById('root')).render(<App />);
