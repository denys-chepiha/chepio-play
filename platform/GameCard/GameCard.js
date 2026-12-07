// Components
import markup from './GameCard.html?raw'
// Styles
import './GameCard.css'

const template = document.createElement('template')
template.innerHTML = markup
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const hoverAvailable = matchMedia('(any-hover: hover)')

export default function GameCard(game) {
  const card = template.content.firstElementChild.cloneNode(true)
  const find = selector => card.querySelector(selector)
  const front = find('.card-front')
  const back = find('.card-back')
  const toggle = find('.flip-toggle')
  const cover = find('.cover-stage')
  const launch = find('.launch')
  const image = find('.screenshot')
  const gallery = find('.gallery')
  const rotation = find('.rotation')
  const slides = game.screenshots ?? []

  card.dataset.game = game.id
  card.setAttribute('aria-label', game.name)
  find('.game-title').textContent = game.name
  find('.preview-title').textContent = game.name
  find('.game-subtitle').textContent = game.subtitle
  find('.game-description').textContent = game.description
  find('.cover-picture').src = game.cover
  find('.cover-picture').alt = game.coverAlt ?? ''
  if (game.character) {
    const character = find('.cover-character')
    character.src = game.character
    character.hidden = false
  }
  const facts = find('.game-facts')
  facts.hidden = !game.facts?.length
  for (const { label, value } of game.facts ?? []) {
    const pair = document.createElement('div')
    const term = document.createElement('dt')
    const detail = document.createElement('dd')
    term.textContent = label
    detail.textContent = value
    pair.append(term, detail)
    facts.append(pair)
  }
  back.id = 'preview-' + game.id
  back.setAttribute('aria-label', (slides.length ? 'Описание и кадры игры ' : 'Описание игры ') + game.name)
  if (slides.length > 1) back.setAttribute('aria-roledescription', 'карусель')
  cover.setAttribute('aria-label', 'Посмотреть игру ' + game.name)
  toggle.setAttribute('aria-controls', back.id)
  if (game.path) {
    launch.href = game.path
    launch.setAttribute('aria-label', 'Играть в ' + game.name)
  } else {
    launch.hidden = true
    find('.development-status').hidden = false
  }
  find('.gallery-controls').hidden = slides.length < 2
  gallery.hidden = !slides.length
  if (!slides.length) {
    image.src = game.cover
    image.alt = game.coverAlt ?? ''
    if (game.character) image.after(find('.cover-character').cloneNode())
  }

  let index = 0
  let open = false
  let pinned = false
  let hovered = false
  let paused = reducedMotion.matches
  let timer

  function showSlide(next) {
    if (!slides.length) return
    index = (next + slides.length) % slides.length
    const slide = slides[index]
    image.alt = slide.alt
    image.src = slide.src
    find('.slide-count').textContent = (index + 1) + ' / ' + slides.length
    find('.slide-title').textContent = slide.caption
  }

  function syncRotation() {
    clearInterval(timer)
    const playing = open && !paused && !document.hidden && slides.length > 1
    rotation.classList.toggle('playing', playing)
    rotation.setAttribute('aria-label', playing ? 'Приостановить показ' : 'Включить автопоказ')
    find('.slide-info').setAttribute('aria-live', playing ? 'off' : 'polite')
    if (playing) timer = setInterval(() => showSlide(index + 1), 5500)
  }

  function step(direction) {
    paused = true
    syncRotation()
    showSlide(index + direction)
  }

  function flip(show) {
    if (show === open) return
    open = show
    if (show) showSlide(index)
    card.classList.toggle('flipped', show)
    toggle.setAttribute('aria-expanded', String(show))
    find('.flip-label').textContent = show ? 'К обложке' : 'Об игре'
    front.inert = show
    back.inert = !show
    front.setAttribute('aria-hidden', String(show))
    back.setAttribute('aria-hidden', String(!show))
    syncRotation()
  }

  function closePreview() {
    pinned = false
    if (back.contains(document.activeElement)) toggle.focus({ preventScroll: true })
    flip(false)
  }

  card.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || !hoverAvailable.matches) return
    hovered = true
    flip(true)
  })
  card.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return
    hovered = false
    if (!pinned && !back.querySelector(':focus-visible')) closePreview()
  })
  back.addEventListener('focusout', event => {
    if (!pinned && !hovered && !back.contains(event.relatedTarget)) flip(false)
  })
  cover.addEventListener('click', () => {
    pinned = true
    toggle.focus({ preventScroll: true })
    flip(true)
  })
  toggle.addEventListener('click', event => {
    if (open) { closePreview(); return }
    pinned = true
    if (!event.detail) paused = true
    flip(true)
    if (!event.detail && slides.length > 1) find('.previous').focus({ preventScroll: true })
  })
  find('.previous').addEventListener('click', () => step(-1))
  find('.next').addEventListener('click', () => step(1))
  rotation.addEventListener('click', () => { paused = !paused; syncRotation() })
  gallery.addEventListener('focusin', event => {
    if (!gallery.contains(event.relatedTarget) && event.target.matches(':focus-visible')) {
      paused = true
      syncRotation()
    }
  })
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    step(event.key === 'ArrowLeft' ? -1 : 1)
  })
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) { event.preventDefault(); closePreview() }
  })

  const stage = find('.screenshot-stage')
  let touchStart
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    touchStart = { x: event.clientX, y: event.clientY }
    stage.setPointerCapture(event.pointerId)
  })
  stage.addEventListener('pointerup', event => {
    if (!touchStart || !event.isPrimary) return
    const dx = event.clientX - touchStart.x
    const dy = event.clientY - touchStart.y
    touchStart = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
  })
  stage.addEventListener('pointercancel', () => { touchStart = null })
  reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; syncRotation() })
  document.addEventListener('visibilitychange', syncRotation)
  return card
}
