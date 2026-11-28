import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5173,
    watch: {
      usePolling: true,
      interval: 100,
    },
    hmr: {
      overlay: true,
    },
    proxy: {
      '/api': {
        target: loadEnv(mode, process.cwd(), 'CAMPUS_API_TARGET').CAMPUS_API_TARGET || 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
}));
