import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, 'CORE'),
      '@env': path.resolve(__dirname, 'ENVIRONMENTS'),
      '@assets': path.resolve(__dirname, 'ASSETS'),
      '@ui': path.resolve(__dirname, 'UI'),
    },
  },
  optimizeDeps: {
    entries: ['index.html', 'UI/main.tsx'],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
    watch: {
      ignored: ['**/*.jpg', '**/dist/**', '**/MAPS/**', '**/scripts/**', '**/DOCUMENTATION/**', '**/.aistudio/**'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1400,
  },
});
