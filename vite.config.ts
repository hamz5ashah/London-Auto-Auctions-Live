import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Connect } from 'vite';

// Keep the dealer entry separate on direct visits, tab reloads and deep links.
const serveDealer: Connect.NextHandleFunction = (req, res, next) => {
  const original = req.url || '/';
  const pathname = original.split('?')[0];
  if (pathname === '/admin' || pathname === '/admin.html' || pathname.startsWith('/admin/')) {
    req.url = '/admin.html' + original.slice(pathname.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  next();
};

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'dealer-entry',
        configureServer(server) {
          server.middlewares.use(serveDealer);
        },
        configurePreviewServer(server) {
          server.middlewares.use(serveDealer);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    build: {
      rolldownOptions: {
        input: {
          index: path.resolve(import.meta.dirname, 'index.html'),
          admin: path.resolve(import.meta.dirname, 'admin.html'),
        },
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'firebase-core',
                priority: 10,
                test: /@firebase[\/](app|component|util|logger|webchannel-wrapper)/,
              },
              { name: 'firestore', test: /@firebase[\/]firestore/ },
              { name: 'firebase-auth', test: /@firebase[\/]auth/ },
            ],
          },
        },
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '127.0.0.1',
      proxy: process.env.CATALOGUE_API
        ? { '/api': { target: process.env.CATALOGUE_API, changeOrigin: true } }
        : undefined,
      port: 3000,

      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
