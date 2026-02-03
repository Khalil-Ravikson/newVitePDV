import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  // ✅ ESTA LINHA CORRIGE OS CAMINHOS E RESOLVE A TELA BRANCA
  base: './',
  plugins: [react()],
});