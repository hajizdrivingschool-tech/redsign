import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import { categories } from './data';

// Used by scripts/finish-build.mjs
export const home = () =>
  renderToString(
    <StrictMode>
      <App categories={categories} />
    </StrictMode>,
  );
