import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 6060,
    strictPort: true, // cada versión en su puerto fijo; si está ocupado, avisa en vez de saltar a otro
    proxy: {
      '/api': 'http://localhost:4040'
    }
  }
});
