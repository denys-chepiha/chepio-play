// Components
import { icon } from './art.js'
// Services
import { hasSound } from './profiles.js'

export const byId = id => document.getElementById(id)
export const escapeText = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export const button = (action, symbol, label, cls = 'cream') => '<button class="game-button '+cls+'" data-action="'+action+'">'+icon(symbol)+'<span>'+label+'</span></button>'
export const clockText = minutes => String(Math.floor(minutes / 60)).padStart(2,'0') + ':' + String(minutes % 60).padStart(2,'0')
let cancelDialog = null
let audioContext = null

export function modal(kind, content, onClose, dismissible = true) {
  const dialog = byId('dialog')
  dialog.dataset.kind = kind
  byId('dialog-body').innerHTML = content
  byId('close').hidden = !dismissible
  cancelDialog = onClose || closeModal
  if (!dialog.open) dialog.showModal()
  const focus = dialog.querySelector('[data-focus]') || (!dismissible && dialog.querySelector('button:not([hidden])'))
  if (focus) focus.focus({ preventScroll: true })
}
export function closeModal() {
  if (byId('dialog').open) byId('dialog').close()
  cancelDialog = null
  window.speechSynthesis?.cancel()
}
export function requestClose() { if (!byId('close').hidden) (cancelDialog || closeModal)() }
export function announce(message) { byId('announcement').textContent = message }
export function say(message) {
  announce(message)
  if (!hasSound() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return
  const utterance = new SpeechSynthesisUtterance(message)
  utterance.lang = 'ru-RU'
  utterance.rate = 0.9
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}
export function chime(kind = 'tap') {
  if (!hasSound()) return
  try {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    audioContext ||= new Context()
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {})
    const notes = kind === 'success' ? [523.25, 659.25, 783.99] : kind === 'retry' ? [349.23, 392] : [587.33]
    notes.forEach((f,i) => {
      const start = audioContext.currentTime + i * .105
      const osc = audioContext.createOscillator(), gain = audioContext.createGain()
      osc.type = 'triangle'
      osc.frequency.value = f
      gain.gain.setValueAtTime(.001, start)
      gain.gain.exponentialRampToValueAtTime(.09,start+.012)
      gain.gain.exponentialRampToValueAtTime(.001,start+.15)
      osc.connect(gain).connect(audioContext.destination)
      osc.start(start)
      osc.stop(start+.16)
    })
  } catch { /* Audio availability is independent of play. */ }
}
