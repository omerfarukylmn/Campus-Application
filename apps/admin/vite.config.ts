import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // pnpm phone: panel Cloudflare tüneliyle (…trycloudflare.com) açıldığında Vite o adresi kabul etsin
  server: { port: 5173, allowedHosts: ['.trycloudflare.com'] },
  // antd tek başına büyük bir paket; uyarı eşiğini buna göre ayarlıyoruz
  build: { chunkSizeWarningLimit: 1200 },
});
