const entries = import.meta.glob('../Games/*/game.js', { eager: true, import: 'default' })
const playablePages = new Set(Object.keys(import.meta.glob('../Games/*/index.html')))

export const games = Object.entries(entries).map(([file, game]) => {
  const folder = file.slice(0, file.lastIndexOf('/'))
  const id = folder.split('/').at(-1).toLowerCase()
  const path = playablePages.has(folder + '/index.html') ? './games/' + encodeURIComponent(id) + '/' : null
  return { ...game, id, path }
}).sort((a, b) => Number(!a.path) - Number(!b.path) || (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
