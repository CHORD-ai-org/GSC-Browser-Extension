import { defineConfig } from 'vite';

// Content scripts are injected as classic scripts, so this entry is IIFE.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/content/extract.ts',
      output: {
        format: 'iife',
        entryFileNames: 'content/extract.js',
      },
    },
  },
});
