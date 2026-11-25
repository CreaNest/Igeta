// 公開サイトのビルドと試験の設定。入口は雛形自身の index.html。成果物は dist/index.html と dist/app.js の決まった名前 (css 以外の資産は assets/ の下に [name]-[hash])。
// `@/` は src/ の絶対パス (tsconfig の paths と同じ)。

import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: 'index.html',
      output: {
        entryFileNames: 'app.js',
        assetFileNames: (asset) => (asset.names.some((name) => name.endsWith('.css')) ? 'app.css' : 'assets/[name]-[hash][extname]'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/shared/test-support/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
