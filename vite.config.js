import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/*
 * `vite build`                 static site in dist/ (GitHub Pages)
 * `vite build --mode single`   one self-contained HTML file in dist-single/
 * `vite build --mode test`     like single, but with internals exposed for the browser tests
 */
export default defineConfig(({ mode }) => {
  const single = mode === 'single' || mode === 'test';
  return {
    base: './',
    // public/ only holds files for the hosted site; the single HTML file stays on its own.
    publicDir: single ? false : 'public',
    plugins: single ? [viteSingleFile()] : [],
    build: { outDir: mode === 'test' ? 'dist-test' : single ? 'dist-single' : 'dist', emptyOutDir: true }
  };
});
