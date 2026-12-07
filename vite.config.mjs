// Core
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  root: 'games/hospital',
  base: command === 'build' ? './' : '/games/hospital/',
  build: { outDir: '../../dist/games/hospital', emptyOutDir: true, target: 'safari16.4', modulePreload: { polyfill: false } }
}))
