import { keep } from './quiz';

// The colors are in style.css. The first one is the standard, also in public/theme.js
export const palettes = [
  { id: 'sabah', name: 'الصباح' },
  { id: 'shams', name: 'الشمس' },
  { id: 'bahr', name: 'البحر' },
  { id: 'road', name: 'الطريق' },
  { id: 'highway', name: 'الأوتوستراد' },
  { id: 'deep', name: 'بحر غامق' },
];

// The bar of the browser gets the color of the sky
export function paintBar() {
  const sky = getComputedStyle(document.documentElement).getPropertyValue('--color-sky').trim();
  if (sky) document.querySelector('meta[name=theme-color]')?.setAttribute('content', sky);
}

export const nowPalette = () =>
  Math.max(
    0,
    palettes.findIndex(({ id }) => id === document.documentElement.dataset.palette),
  );
export function setPalette(at: number) {
  document.documentElement.dataset.palette = palettes[at].id;
  paintBar();
  keep('localStorage', 'dq-palette', palettes[at].id);
}
