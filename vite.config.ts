import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fetchLiveTrains, parseRouteParams } from './api/_lib/viaggiatreno';

function localTrainsApiPlugin(): Plugin {
  return {
    name: 'local-trains-api',
    configureServer(server) {
      server.middlewares.use('/api/trains', async (req, res) => {
        const url = new URL(req.url ?? '', 'http://localhost');
        const { from, to } = parseRouteParams(
          url.searchParams.get('from') ?? undefined,
          url.searchParams.get('to') ?? undefined,
          url.searchParams.get('direction') ?? undefined
        );

        res.setHeader('Content-Type', 'application/json');
        try {
          const payload = await fetchLiveTrains(from, to);
          res.statusCode = 200;
          res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = 502;
          res.end(
            JSON.stringify({
              error: 'LIVE_UNAVAILABLE',
              message:
                error instanceof Error ? error.message : 'Upstream error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    localTrainsApiPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Treni Ciampino · Frascati · Termini',
        short_name: 'Treni FL4/FL6',
        description:
          'Orari, ritardi e binari in tempo reale per i treni tra Ciampino, Frascati e Roma Termini',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        lang: 'it',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/trains/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'trains-live-cache',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 15,
                maxAgeSeconds: 60 * 15,
              },
            },
          },
        ],
      },
    }),
  ],
});
