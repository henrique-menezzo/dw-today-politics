import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  plugins: [react()],
  // a stamp per build, so the phone frame never loads a cached older page
  define: { __BUILD__: JSON.stringify(String(Date.now())) },
  server: { port: process.env.PORT ? Number(process.env.PORT) : undefined, host: true },
}));
