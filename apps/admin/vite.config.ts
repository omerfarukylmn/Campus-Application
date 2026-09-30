import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // antd tek başına büyük bir paket; uyarı eşiğini buna göre ayarlıyoruz
  build: { chunkSizeWarningLimit: 1200 },
});
