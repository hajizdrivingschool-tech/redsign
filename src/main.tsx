import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { categories } from './data';
import { paintBar } from './palette';
import './style.css';

paintBar();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App categories={categories} />
  </StrictMode>,
);
