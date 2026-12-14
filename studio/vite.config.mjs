import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

const {origin} = JSON.parse(readFileSync(new URL('./asset-inputs.json', import.meta.url), 'utf8'));
const proxy = {
  '/infilteriterations-mirror/': {target: origin, changeOrigin: true},
  '/infilteriteration_viewer/': {target: origin, changeOrigin: true},
  '/sparkle/assets/studio/builtin-env/': {target: origin, changeOrigin: true},
};
// Serve the same editable worker modules at their stable production URLs.
const poseSources = {
  'pose/pose-worker.js': new URL('./src/pose-worker.mjs', import.meta.url),
  'pose/body-association.mjs': new URL('./src/body-association.mjs', import.meta.url),
};
const poseWorkers = {
  name: 'sparkle-pose-workers',
  configureServer(server) {
    for (const [path, source] of Object.entries(poseSources)) {
      server.middlewares.use('/sparkle/' + path, (_request, response) => {
        response.setHeader('Content-Type', 'text/javascript');
        response.end(readFileSync(source));
      });
    }
  },
  generateBundle() {
    for (const [fileName, source] of Object.entries(poseSources)) {
      this.emitFile({type: 'asset', fileName, source: readFileSync(source)});
    }
  },
};
export default defineConfig({
  plugins: [poseWorkers],
  base: '/sparkle/',
  define: {'import.meta.env.VITE_PUBLIC_ASSET_BASE': JSON.stringify('/infilteriterations-mirror/')},
  server: {host: '127.0.0.1', proxy},
  preview: {host: '127.0.0.1', proxy},
  worker: {format: 'es'},
  build: {
    target: 'es2022',
    assetsInlineLimit: file => file.replaceAll('\\', '/').includes('/src/artwork/templates/') ? false : undefined,
    rollupOptions: {output: {assetFileNames: asset => asset.name === 'sparkle_logo.jpg'
      ? 'brand/sparkle_logo.jpg' : 'assets/[name]-[hash][extname]'}},
  },
});
