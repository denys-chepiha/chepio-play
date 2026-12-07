// Core
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  build: {
    outDir: 'dist', target: 'safari16.4', modulePreload: { polyfill: false },
    rollupOptions: { input: { library: resolve('index.html'), hospital: resolve('games/hospital/index.html'), update: resolve('update/index.html') } }
  }
}))
