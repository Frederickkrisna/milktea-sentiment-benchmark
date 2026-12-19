import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// site/ is what dashboard.py and Vercel serve. It also holds the data files that
// Python scripts write (aggregate.json, extensions.json, assets/svm.json), so the
// build writes into it without emptying it.
const site = fileURLToPath(new URL('../site', import.meta.url))
const bundle = 'app'

// dashboard.py runs on 8892 by default. It answers /api/results with live CSVs
// and /predict with local checkpoints, exactly like the production page expects.
const localApi = process.env.DASHBOARD_API ?? 'http://127.0.0.1:8892'

/** Remove the previous hashed bundle so stale files never pile up in site/app. */
function cleanBundle(): Plugin {
  return {
    name: 'clean-site-bundle',
    apply: 'build',
    buildStart() {
      rmSync(fileURLToPath(new URL(`../site/${bundle}`, import.meta.url)), { recursive: true, force: true })
    },
  }
}

const proxy = {
  target: localApi,
  changeOrigin: true,
  // dashboard.py only accepts requests whose Origin matches its own host.
  configure: (server: { on: (event: 'proxyReq', fn: (req: { setHeader: (k: string, v: string) => void }) => void) => void }) =>
    server.on('proxyReq', req => req.setHeader('origin', localApi)),
}

export default defineConfig(({ command }) => ({
  plugins: [react(), cleanBundle()],
  // In dev, serve site/ as static files. In a build, site/ is the output, so copy nothing.
  publicDir: command === 'serve' ? site : false,
  build: {
    outDir: site,
    emptyOutDir: false,
    assetsDir: bundle,
    target: 'es2021',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
  server: {
    // Allows importing ../site/svm.mjs, the single source of the in-browser SVM.
    fs: { allow: ['..'] },
    proxy: { '/api/results': proxy, '/predict': proxy },
  },
}))
