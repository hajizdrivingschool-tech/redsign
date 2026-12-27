// After vite build: puts the ready home page in index.html, and makes sw.js, which keeps the site on the phone
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

// The page is drawn as a first visit sees it
const { window } = new JSDOM('<html data-theme="light" data-palette="sabah">', { url: 'https://example.com/' });
window.matchMedia = () => ({ matches: false });
for (const name of ['window', 'document', 'location']) globalThis[name] = name === 'window' ? window : window[name];

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { home } = await vite.ssrLoadModule('/src/prerender.tsx');
const body = home();
await vite.close();

const page = readFileSync('dist/index.html', 'utf8');
if (!page.includes('<!--home-->')) throw new Error('index.html has no place for the home page');
const ready = page.replace('<!--home-->', () => body);
writeFileSync('dist/index.html', ready);

// The 3D sign and the pictures of the signs are kept only when they are used
const files = [
  '/',
  '/theme.js',
  '/images/icon.svg',
  ...readdirSync('dist/images/categories').map((name) => `/images/categories/${name}`),
  ...readdirSync('dist/assets')
    .filter((name) => !name.startsWith('sign3d') && (!name.endsWith('.woff2') || !/latin-ext|cyrillic/.test(name)))
    .map((name) => `/assets/${name}`),
];
const hash = createHash('sha256').update(ready).update(readFileSync('src/sw.js'));
for (const file of files.slice(1)) hash.update(file).update(readFileSync(`dist${file}`));
writeFileSync(
  'dist/sw.js',
  readFileSync('src/sw.js', 'utf8')
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace("['__FILES__']", JSON.stringify(files)),
);
process.exit(0);
