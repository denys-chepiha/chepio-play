// Services
import Room from './Room.js'
// Consts
import { ROOM_PATH, newCode, validCode } from './protocol.js'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith(ROOM_PATH)) return env.ASSETS.fetch(request)
    const key = url.pathname.slice(ROOM_PATH.length)
    if (key !== 'new' && !validCode(key)) return new Response('Unknown room route', { status: 404 })
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket required', { status: 426 })
    const origin = request.headers.get('Origin')
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim())
    if (origin && origin !== url.origin && !allowed.includes(origin)) return new Response('Origin unavailable', { status: 403 })
    // Only the public /new route can allocate a room. A join never creates it.
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = key === 'new' ? newCode() : key
      url.pathname = ROOM_PATH + code
      url.searchParams.set('create', key === 'new' ? '1' : '0')
      const response = await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(url, request))
      if (response.status !== 409) return response
    }
    return new Response('Try again', { status: 503 })
  }
}

export class IslandRoom {
  async fetch(request) {
    const url = new URL(request.url)
    const code = url.pathname.slice(ROOM_PATH.length)
    if (url.searchParams.get('create') === '1') {
      if (this.room) return new Response('Code in use', { status: 409 })
      this.room = new Room(code, () => { this.room = null })
    }
    const [client, server] = Object.values(new WebSocketPair())
    server.accept()
    if (this.room) this.room.join(server, url.searchParams.get('fighter'))
    else server.close(4001, 'missing')
    return new Response(null, { status: 101, webSocket: client })
  }
}
