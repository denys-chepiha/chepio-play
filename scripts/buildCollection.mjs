// Core
import { createHash } from 'node:crypto'
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const gameDir = fileURLToPath(new URL('../dist/games/hospital/', import.meta.url))
const worker = await readFile(new URL('../games/hospital/worker.js', import.meta.url), 'utf8')
const entries = await readdir(gameDir, { recursive: true, withFileTypes: true })
const files = entries.filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => relative(gameDir, join(entry.parentPath, entry.name)).split(sep).join('/')).sort()
const digest = createHash('sha256').update(worker)
for (const file of files) digest.update(file).update('\0').update(await readFile(join(gameDir, file)))
const revision = digest.digest('hex').slice(0,20)
await writeFile(join(gameDir,'sw.js'), worker.replace('__HOSPITAL_FILES__', JSON.stringify(files)).replace('__HOSPITAL_REVISION__',revision))
await copyFile(new URL('../index.html', import.meta.url), new URL('../dist/index.html', import.meta.url))
console.log('Hospital offline assets: ' + files.length + ' · ' + revision)
