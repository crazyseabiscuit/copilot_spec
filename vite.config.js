import { defineConfig } from 'vite'

export default defineConfig({
  root: '.',
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: './src/index.html'
    }
  },
  server: {
    port: 5173,
    open: true
  },
  optimizeDeps: {
    exclude: ['sortablejs']
  }
})