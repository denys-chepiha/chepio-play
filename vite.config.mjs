// Core
import { existsSync, globSync } from 'node:fs'
import { basename, dirname } from 'node:path'
import { defineConfig, normalizePath } from 'vite'
// Adapters
import localRooms from './Games/Armageddon/network/localRooms.js'

export default defineConfig(({ command, mode }) => {
  const islandOnly = command === 'build' && mode === 'armageddon'
  const pages = new Map(globSync('Games/*/game.js').map(file => {
    const folder = normalizePath(dirname(file))
    return ['games/' + encodeURIComponent(basename(folder).toLowerCase()) + '/', folder + '/index.html']
  }).filter(([route, entry]) => existsSync(entry) && (!islandOnly || route === 'games/armageddon/')))

  return {
    base: command === 'build' ? './' : '/',
    plugins: [{
      name: 'game-pages',
      enforce: 'post',
      configureServer(server) {
        if (server.httpServer) localRooms(server.httpServer)
        server.middlewares.use((request, response, next) => {
          const url = new URL(request.url, 'http://localhost')
          const path = url.pathname.slice(1)
          if (pages.has(path + '/')) {
            response.writeHead(308, { Location: url.pathname + '/' + url.search }).end()
            return
          }
          const route = path.match(/^games\/[^/]+\//)?.[0]
          const entry = pages.get(route)
          if (entry) {
            const file = path.slice(route.length) || 'index.html'
            const sourceDir = normalizePath(dirname(entry))
            if (existsSync(sourceDir + '/' + file)) request.url = '/' + encodeURI(sourceDir) + '/' + file + url.search
          }
          next()
        })
      },
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          for (const [route, source] of pages) {
            const page = bundle[source]
            delete bundle[source]
            page.fileName = decodeURIComponent(route) + 'index.html'
            bundle[page.fileName] = page
          }
        }
      }
    }],
    build: {
      outDir: islandOnly ? 'dist-armageddon' : 'dist', copyPublicDir: !islandOnly,
      target: 'safari16.4', modulePreload: { polyfill: false },
      rollupOptions: { input: islandOnly ? [...pages.values()] : ['index.html', 'update/index.html', ...pages.values()] }
    }
  }
})
