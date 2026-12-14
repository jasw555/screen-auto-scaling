import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig, type UserConfig } from 'vite';

const entry = fileURLToPath(new URL('./src/index.ts', import.meta.url));

export default defineConfig(({ mode }): UserConfig => {
  if (mode === 'library') {
    return {
      build: {
        target: 'es2022',
        lib: { entry, formats: ['es'], fileName: 'index' },
      },
    };
  }

  return {
    root: 'examples',
    base: './',
    plugins: [vue()],
    resolve: { alias: { '@jasw/screen-auto-scaling': entry } },
    build: { outDir: '../demo-dist', emptyOutDir: true },
  };
});
