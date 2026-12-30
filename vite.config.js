import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset paths so the build works under a sub-path such as GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
});
