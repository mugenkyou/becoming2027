import { defineConfig } from 'vite';

// Three static pages; demo.html is the original dashboard and is served untouched.
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { index: 'index.html', demo: 'demo.html', create: 'create.html' } } },
});
