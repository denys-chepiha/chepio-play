// Core
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
// Domain
import { byteRange } from '../platform/byteRange.js'
// Adapters
import localRooms from '../Games/Armageddon/network/localRooms.js'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.env.PORT || 4173)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' }
await stat(resolve(root, 'index.html'))
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const path = resolve(root, '.' + decodeURIComponent(url.pathname))
    if (path !== resolve(root) && !path.startsWith(resolve(root) + sep)) {
      res.writeHead(403).end()
      return
    }
    let file = path
    if ((await stat(path)).isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(308, { Location: url.pathname + '/' + url.search }).end()
        return
      }
      file = resolve(path, 'index.html')
    }
    const {size} = await stat(file)
    const headers = { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Length':size, 'Accept-Ranges':'bytes' }
    let slice
    if (req.headers.range) {
      slice = byteRange(req.headers.range,size)
      if (!slice) { res.writeHead(416,{'Content-Range':'bytes */'+size}).end(); return }
      headers['Content-Length'] = slice.end-slice.start+1
      headers['Content-Range'] = 'bytes '+slice.start+'-'+slice.end+'/'+size
    }
    res.writeHead(slice?206:200, headers)
    if (req.method === 'HEAD') res.end()
    else createReadStream(file,slice).on('error', () => res.destroy()).pipe(res)
  } catch {
    res.writeHead(404).end()
  }
})
localRooms(server)
server.listen(port, '0.0.0.0', () => {
  const addresses = Object.values(networkInterfaces()).flat().filter(item => item && item.family === 'IPv4' && !item.internal)
  for (const host of ['localhost', ...addresses.map(item => item.address)]) console.log('http://' + host + ':' + port + '/')
})
