import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Tout est incorporé dans dist/index.html : le jeu se lance d'un double-clic, sans serveur.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5, cssCodeSplit: false },
  server: { port: 5211, strictPort: true },
});
