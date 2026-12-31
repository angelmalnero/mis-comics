import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const demo = !!process.env.VITE_DEMO

/** Escribe en sw.js qué archivos guardar para abrir la web sin conexión. Si cambia uno, cambia la versión. */
const sinRed = () => ({
  name: 'sin-red',
  apply: 'build' as const,
  writeBundle({ dir }: { dir?: string }) {
    const l = (readdirSync(dir!, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').slice(dir!.length + 1)).filter(f => f !== 'sw.js').sort()
    const h = createHash('sha256'), sw = readFileSync(`${dir}/sw.js`, 'utf8')
    for (const f of l) h.update(f).update(readFileSync(`${dir}/${f}`))
    // La página se guarda como "./": Cloudflare redirige index.html y una redirección no sirve para abrir la app
    const archivos = JSON.stringify(l.map(f => (f === 'index.html' ? './' : f)))
    writeFileSync(`${dir}/sw.js`, sw.replace('__ARCHIVOS__', () => archivos).replace('__VERSION__', JSON.stringify(h.update(sw).digest('hex').slice(0, 12))))
  },
})

export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://localhost:8787' } },
  plugins: [react(), ...(demo ? [] : [sinRed()])],
  build: demo ? { assetsInlineLimit: 1e8, cssCodeSplit: false, rollupOptions: { output: { codeSplitting: false } } }
    : { rollupOptions: { input: { index: 'index.html', sw: 'src/sw.ts' }, output: { entryFileNames: c => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') } } },
})
