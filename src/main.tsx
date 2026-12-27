import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { categories } from './data';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App categories={categories} />
  </StrictMode>,
);
