import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
}

function vditorAssetsPlugin(): Plugin {
  const vditorDistDir = path.resolve(__dirname, 'node_modules/vditor/dist')
  const urlPrefix = '/vditor/dist/'

  const serveMiddleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const reqUrl = req.url?.split('?')[0] ?? ''
    if (!reqUrl.startsWith(urlPrefix)) {
      next()
      return
    }
    const relPath = decodeURIComponent(reqUrl.slice(urlPrefix.length))
    const filePath = path.resolve(vditorDistDir, relPath)
    if (!filePath.startsWith(vditorDistDir + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      next()
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    fs.createReadStream(filePath).pipe(res)
  }

  return {
    name: 'vditor-local-assets',
    configureServer(server) {
      server.middlewares.use(serveMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveMiddleware)
    },
    closeBundle() {
      const targetDir = path.resolve(__dirname, 'dist/vditor/dist')
      if (fs.existsSync(vditorDistDir)) {
        fs.cpSync(vditorDistDir, targetDir, { recursive: true, force: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    vditorAssetsPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      includeAssets: [
        'favicon.ico',
        'favicon-16x16.png',
        'favicon-32x32.png',
        'apple-touch-icon.png',
        'android-chrome-192x192.png',
        'android-chrome-512x512.png',
        'site.webmanifest',
      ],
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        globIgnores: ['**/vditor/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/vditor\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/vditor/dist/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'vditor-assets-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8088',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8088',
        changeOrigin: true,
      },
    },
  },
})
