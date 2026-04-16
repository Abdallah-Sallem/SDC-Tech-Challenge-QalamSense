import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@core':     resolve(__dirname, 'src/core'),
      '@ui':       resolve(__dirname, 'src/ui'),
      '@security': resolve(__dirname, 'src/security'),
      '@storage':  resolve(__dirname, 'src/storage'),
      '@shared':   resolve(__dirname, 'src/shared'),
    }
  },

  build: {
    target: 'es2020',
  }
})
