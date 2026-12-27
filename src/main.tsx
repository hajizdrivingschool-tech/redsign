import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { categories } from './data';
import { paintBar } from './palette';
import './style.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App categories={categories} />
  </StrictMode>
);

// The build puts the home page of a first visit in index.html, so people see it before this code comes.
// React goes on with it when it fits this visit. Otherwise it draws the page again
function isFirstVisit() {
  try {
    return (
      root.childElementCount > 0 &&
      location.hash.length < 3 &&
      !Object.keys(localStorage).some((key) => key.startsWith('dq-')) &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

paintBar();
if (isFirstVisit()) hydrateRoot(root, app);
else createRoot(root).render(app);
void import('./fonts.css');
delete document.documentElement.dataset.opening;

// Keeps the site on the phone, so it opens at once the next time, also without internet
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
