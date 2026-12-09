import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  let currentBuildFiles = new Set<string>();
  return {
    build: {
      // PDF/XLSX/SQLite engines are intentionally bundled for a fully offline app.
      chunkSizeWarningLimit: 1500,
      // The sandbox's safe-delete shim can stall Vite's own emptyDir call.
      // Callers clear dist/ explicitly before building instead.
      emptyOutDir: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Only files referenced by the built page belong in dist/assets. Older
      // hashed bundles left behind by emptyOutDir: false would otherwise be
      // packed into every installer and push it past the size target.
      {
        name: 'clean-stale-build-assets',
        apply: 'build',
        generateBundle(_options, bundle): void {
          // Includes main bundles, lazy chunks and emitted binary assets.
          currentBuildFiles = new Set(Object.keys(bundle).map((file) => path.basename(file)));
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const assetsDir = path.join(distDir, 'assets');
          if (!fs.existsSync(assetsDir)) return;
          for (const name of fs.readdirSync(assetsDir)) {
            const file = path.join(assetsDir, name);
            if (!fs.statSync(file).isFile()) continue;
            const isHashedBundle = /-[\w-]{8,}\.(js|css)$/.test(name);
            if (isHashedBundle && !currentBuildFiles.has(name)) {
              fs.rmSync(file, { force: true });
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
