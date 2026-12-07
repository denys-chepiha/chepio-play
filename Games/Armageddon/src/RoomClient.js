// Consts
import { ROOM_PATH } from '../network/protocol.js'

const errors = {
  4001: 'Комната не найдена. Проверьте код у ведущего.',
  4002: 'В комнате уже четыре бойца.',
  4003: 'Отряд уже высадился. Присоединиться можно перед следующей миссией.',
  4004: 'Время комнаты истекло. Создайте новую комнату.'
}

export default class RoomClient {
  constructor(packet, closed) { this.packet = packet; this.closed = closed }

  connect(key, fighter) {
    this.leave()
    let socket
    try {
      const url = new URL(ROOM_PATH + key, import.meta.env.VITE_ARMAGEDDON_SERVER || location.origin)
      url.protocol = ['https:', 'wss:'].includes(url.protocol) ? 'wss:' : 'ws:'
      url.searchParams.set('fighter', fighter)
      socket = new WebSocket(url)
    } catch { this.closed('Проверьте адрес сервера комнат.'); return }
    this.socket = socket
    this.timeout = setTimeout(() => {
      this.leave()
      this.closed('Сервер комнат не ответил. Проверьте подключение и повторите вход.')
    }, 9000)
    let joined = false
    socket.addEventListener('message', event => {
      if (socket !== this.socket) return
      let data
      try { data = JSON.parse(event.data) } catch { return }
      if (data.type === 'welcome') { clearTimeout(this.timeout); joined = true }
      this.packet(data)
    })
    socket.addEventListener('close', event => {
      if (socket !== this.socket) return
      this.socket = null; clearTimeout(this.timeout)
      this.closed(errors[event.code] || (joined ? 'Связь с комнатой потеряна. Войдите по коду или создайте новую.' : 'Сервер комнат недоступен. Проверьте подключение к игре.'))
    })
  }

  send(message) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }

  leave() {
    clearTimeout(this.timeout)
    const socket = this.socket
    this.socket = null
    if (socket && socket.readyState < WebSocket.CLOSING) socket.close()
  }
}
