import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: './',
  resolve: {
    alias: {
      '@storage': fileURLToPath(
        new URL(mode === 'mac' ? './src/mac.ts' : './src/browser.ts', import.meta.url),
      ),
    },
  },
  build: { target: mode === 'mac' ? 'safari17' : 'baseline-widely-available' },
}))
