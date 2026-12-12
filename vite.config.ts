import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      // Match a static host with directory indexes and a custom 404 document.
      name: 'directory-index',
      configurePreviewServer(server) {
        const dist = server.config.build.outDir
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split('?')[0]
          if (!path || !/^\/[a-z0-9/-]*$/.test(path)) return next()
          if (existsSync(join(dist, path, 'index.html'))) {
            req.url = join(path, 'index.html')
            return next()
          }
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(readFileSync(join(dist, '404.html')))
        })
      },
    },
  ],
  build: { chunkSizeWarningLimit: 2000 },
})
