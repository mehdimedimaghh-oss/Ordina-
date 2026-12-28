import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { writeFileSync, existsSync } from 'node:fs';

// The guests' QR menu (public/rooftop) is plain files: give it the database address and the PUBLIC key
// (the same public key the app already uses) so "Order to your room" can work. Never the secret key.
const atobSafe = s => { try { return Buffer.from(String(s || ''), 'base64').toString(); } catch { return ''; } };
const roomConfig = (env = {}) => ({
  name: 'room-config',
  apply: 'build',
  configResolved(c) { env = c.env; },
  closeBundle() {
    const url = (env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, ''), key = (env.VITE_SUPABASE_ANON_KEY || '').trim();
    if (key.startsWith('sb_secret_') || /service_role/.test(atobSafe(key.split('.')[1]))) throw new Error('VITE_SUPABASE_ANON_KEY is a SECRET key: use the public (anon / publishable) key');
    if (!url || !key || !existsSync('dist/rooftop')) return;
    writeFileSync('dist/rooftop/config.js', `window.ROOM_CFG = ${JSON.stringify({ url, key })};\n`);
  },
});

export default defineConfig({
  build: {
    rollupOptions: {
      // the 3D rooftop (Three.js) is a separate file, downloaded only when the owner opens it
      // (only a name: grouping is left to the bundler, so shared app code never moves into the 3D file)
      output: { chunkFileNames: c => (c.moduleIds.some(id => id.includes('/src/procurement/')) ? 'assets/procurement-[hash].js' : c.moduleIds.some(id => id.includes('node_modules/three') || id.includes('/src/rooftop/')) ? 'assets/rooftop-[hash].js' : 'assets/[name]-[hash].js') },
    },
  },
  plugins: [
    roomConfig(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.png', 'logo.png', 'terrace.jpg', 'apple-touch-icon.png', 'robots.txt'],
      manifest: {
        name: 'Comande Pranzo',
        short_name: 'Comande',
        description: 'Lunch orders · Concordia Hotel & Private Dependance · Fugari Bistrot',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#1E1E1E',
        theme_color: '#14224A',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        globIgnores: ['**/rooftop-*.js', 'rooftop/**', '**/procurement-*'],   // waiters' devices don't download the 3D part or the guests' rooftop menu
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/rooftop/],   // /rooftop/ is the guests' QR menu, not the staff app
        // never cache the database: orders must always be live
        runtimeCaching: [
          { urlPattern: ({ url }) => /\/assets\/rooftop-.*\.js$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'rooftop-3d' } },
          { urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com', handler: 'StaleWhileRevalidate', options: { cacheName: 'google-fonts-css' } },
          { urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com', handler: 'CacheFirst', options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 31536000 }, cacheableResponse: { statuses: [0, 200] } } },
        ],
      },
    }),
  ],
});
