import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api/v1': {
        target: process.env.VITE_BACKEND_URL || 'http://127.0.0.1:6001',
        changeOrigin: true,
      },
      '/health': {
        target: process.env.VITE_BACKEND_URL || 'http://127.0.0.1:6001',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 3000,
  },
});
