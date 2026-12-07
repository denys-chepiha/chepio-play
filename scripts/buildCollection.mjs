// Core
import { createHash } from 'node:crypto'
import { copyFile, cp, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
// Domain
import { byteRange } from '../platform/byteRange.js'

const islandOnly = process.argv.includes('--armageddon')
const gameDir = fileURLToPath(new URL(islandOnly ? '../dist-armageddon/' : '../dist/', import.meta.url))
if (islandOnly) {
  await cp(new URL('../public/icons/', import.meta.url), join(gameDir, 'icons'), { recursive: true })
  await copyFile(new URL('../public/manifest.webmanifest', import.meta.url), join(gameDir, 'manifest.webmanifest'))
  await writeFile(join(gameDir, 'index.html'), '<!doctype html><html lang="ru"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./games/armageddon/"><title>Армагеддон</title><a href="./games/armageddon/">Играть в Армагеддон</a></html>')
}
const worker = byteRange.toString()+'\n'+await readFile(new URL('../platform/worker.js', import.meta.url), 'utf8')
const entries = await readdir(gameDir, { recursive: true, withFileTypes: true })
const files = entries.filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => relative(gameDir, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter(file => file !== 'release.json' && file !== 'update/index.html').sort()
const digest = createHash('sha256').update(worker)
const documents = new Map()
for (const file of files) {
  let contents = await readFile(join(gameDir,file))
  if (file.endsWith('.html')) {
    // Hash the template so the generated revision can also identify the loaded document.
    contents = contents.toString().replace(/(<meta name="chepio-release" content=")[^"]*/,'$1__CHEPIO_BUILD__')
    documents.set(file,contents)
  }
  digest.update(file).update('\0').update(contents)
}
const revision = digest.digest('hex').slice(0,20)
for (const [file,html] of documents) await writeFile(join(gameDir,file),html.replace('__CHEPIO_BUILD__',revision))
await writeFile(join(gameDir,'sw.js'), worker.replace('__LIBRARY_FILES__', JSON.stringify(files)).replace('__LIBRARY_REVISION__',revision))
await writeFile(join(gameDir,'release.json'), JSON.stringify({revision}))
console.log('Chepio Play offline assets: ' + files.length + ' · ' + revision)
