import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const demo = !!process.env.VITE_DEMO
export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://localhost:8787' } },
  plugins: [react()],
  build: demo ? { assetsInlineLimit: 1e8, cssCodeSplit: false, rollupOptions: { output: { codeSplitting: false } } } : {},
})
