import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The security rules in public/_headers do not allow fonts inside the CSS
    assetsInlineLimit: 0,
    // The 3D sign brings three.js. It loads later, on its own
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: ['index.html', '404.html'] },
  },
});
