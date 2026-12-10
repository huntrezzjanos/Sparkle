import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

const {origin} = JSON.parse(readFileSync(new URL('./asset-inputs.json', import.meta.url), 'utf8'));
const proxy = {
  '/infilteriterations-mirror/': {target: origin, changeOrigin: true},
  '/infilteriteration_viewer/': {target: origin, changeOrigin: true},
  '/sparkle/assets/studio/builtin-env/': {target: origin, changeOrigin: true},
};
export default defineConfig({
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
