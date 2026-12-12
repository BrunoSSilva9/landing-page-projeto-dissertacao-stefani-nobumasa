import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/testes/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // os testes do Painel montam uma aba inteira no jsdom; com os arquivos em paralelo passam de 5 s
    testTimeout: 15000,
  },
});
