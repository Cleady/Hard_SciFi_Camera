import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Ensures assets resolve relative to index.html in Electron packaged app
  server: {
    port: 5173
  }
})
