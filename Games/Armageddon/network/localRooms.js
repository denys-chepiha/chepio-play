// Core
import { WebSocketServer } from 'ws'
// Services
import Room from './Room.js'
// Consts
import { ROOM_PATH, newCode, validCode } from './protocol.js'

export default function localRooms(server) {
  const rooms = new Map()
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 768, perMessageDeflate: false })
  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url, 'http://localhost')
    if (!url.pathname.startsWith(ROOM_PATH)) return
    const key = url.pathname.slice(ROOM_PATH.length)
    if (key !== 'new' && !validCode(key)) { socket.end('HTTP/1.1 404 Not Found\r\n\r\n'); return }
    const origin = request.headers.origin
    if (origin && !['http://', 'https://'].some(scheme => origin === scheme + request.headers.host)) {
      socket.end('HTTP/1.1 403 Forbidden\r\n\r\n')
      return
    }
    sockets.handleUpgrade(request, socket, head, peer => {
      let code = key
      if (key === 'new') {
        do { code = newCode() } while (rooms.has(code))
        rooms.set(code, new Room(code, () => rooms.delete(code)))
      }
      const room = rooms.get(code)
      if (room) room.join(peer, url.searchParams.get('fighter'))
      else peer.close(4001, 'missing')
    })
  })
  server.on('close', () => {
    for (const room of rooms.values()) room.close()
    sockets.close()
  })
}
