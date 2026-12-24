import './style.css'
import {
  buildModel,
  displayName,
  normalizeSearch,
  ROOT_ID,
  type FamilyModel,
} from './data'
import { findOverlappingCards, layoutFamily } from './layout'
import { partitionFamily } from './partition'
import {
  escapeHtml,
  regionLabel,
  renderCards,
  renderDetailHtml,
  renderZonesAndEdges,
  type RenderContext,
} from './render'
import type { LayoutResult, Orientation, WingKey } from './types'

interface ViewState {
  k: number
  tx: number
  ty: number
}

interface AppState {
  model: FamilyModel
  focusId: string
  orientation: Orientation
  layout: LayoutResult
  partnerKindred: boolean
  view: ViewState
  panelOpen: boolean
}

const $ = <T extends HTMLElement>(selector: string): T => {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error(`Missing element: ${selector}`)
  return el
}

const canvas = $<HTMLDivElement>('#canvas')
const world = $<HTMLDivElement>('#world')
const panel = $<HTMLElement>('#detail-panel')
const detailBody = $<HTMLDivElement>('#detail-body')
const detailClose = $<HTMLButtonElement>('#detail-close')
const focusNameEl = $<HTMLElement>('#focus-name')
const searchInput = $<HTMLInputElement>('#search-input')
const searchResults = $<HTMLDivElement>('#search-results')
const legendEl = $<HTMLDivElement>('#legend')
const themeBtn = $<HTMLButtonElement>('#btn-theme')
const zoomLabel = $<HTMLSpanElement>('#zoom-label')
const hintEl = $<HTMLDivElement>('#hint')

let state: AppState
let suppressClickUntil = 0
let activeSearchIndex = -1
let currentSearchMatches: string[] = []

function detectOrientation(): Orientation {
  return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape'
}

function computeLayout(): LayoutResult {
  const partition = partitionFamily(state.model, state.focusId)
  state.partnerKindred = partition.partnerKindred
  return layoutFamily(state.model, state.focusId, state.orientation)
}

type Theme = 'parchment' | 'light' | 'dark'
const THEME_CYCLE: Theme[] = ['parchment', 'light', 'dark']

function getTheme(): Theme {
  const stored = localStorage.getItem('family-tree-theme')
  if (stored === 'light' || stored === 'dark' || stored === 'parchment') return stored
  return 'parchment'
}

function applyTheme(theme: Theme) {
  document.body.dataset.theme = theme
  const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length]
  const icon = theme === 'dark' ? '☀' : theme === 'light' ? '☾' : '✦'
  const label = `Theme: ${theme}. Switch to ${next} theme`
  themeBtn.setAttribute('aria-label', label)
  themeBtn.title = label
  themeBtn.textContent = icon
}

function updateHash(id: string) {
  try {
    history.replaceState(null, '', `#${encodeURIComponent(id)}`)
  } catch {
    // history API can be restricted in embedded contexts; ignore.
  }
}

function setFocus(id: string, opts: { openPanel?: boolean; fit?: boolean } = {}) {
  if (!state.model.byId.has(id)) return
  state.focusId = id
  state.layout = computeLayout()
  renderTree()
  detailBody.innerHTML = renderDetailHtml(state.model, id)
  if (opts.openPanel !== undefined) state.panelOpen = opts.openPanel
  syncPanel()
  focusNameEl.textContent = displayName(state.model, id)
  updateLegend()
  updateHash(id)
  if (opts.fit !== false) fitView(true)
  resetHover()
}

function syncPanel() {
  panel.classList.toggle('hidden', !state.panelOpen)
  panel.setAttribute('aria-hidden', state.panelOpen ? 'false' : 'true')
  detailBody.scrollTop = 0
}

function regionArrow(key: WingKey, orientation: Orientation): string {
  if (orientation === 'portrait') {
    switch (key) {
      case 'paternal':
        return '↑'
      case 'maternal':
        return '↙'
      case 'descendants':
        return '↓'
      case 'partner':
        return '↗'
    }
  }
  switch (key) {
    case 'paternal':
      return '←'
    case 'maternal':
      return '→'
    case 'descendants':
      return '↓'
    case 'partner':
      return '↑'
  }
}

function updateLegend() {
  const keys: WingKey[] = ['paternal', 'maternal', 'descendants', 'partner']
  legendEl.innerHTML = keys
    .filter((key) => state.layout.regions[key])
    .map(
      (key) =>
        `<span class="legend-item legend-${key}"><i class="legend-dot"></i>${escapeHtml(regionLabel(key, state.partnerKindred))} <span class="legend-arrow">${regionArrow(key, state.orientation)}</span></span>`,
    )
    .join('')
  hintEl.textContent =
    state.orientation === 'portrait'
      ? 'Drag to pan · Pinch or scroll to zoom · Tap a person to re-center'
      : 'Drag to pan · Scroll to zoom · Click a person to re-center'
}

function renderTree() {
  const ctx: RenderContext = {
    model: state.model,
    layout: state.layout,
    partnerKindred: state.partnerKindred,
  }
  const { svg } = renderZonesAndEdges(ctx)
  const cards = renderCards(ctx)
  const cardsWrap = document.createElement('div')
  cardsWrap.id = 'cards'
  cardsWrap.className = 'cards'
  cardsWrap.appendChild(cards)

  // Persistent gentle highlight of the focused person's direct links.
  for (const path of svg.querySelectorAll<SVGPathElement>('path.edge')) {
    if (path.dataset.a === state.focusId || path.dataset.b === state.focusId) {
      path.classList.add('edge-focus')
    }
  }
  world.replaceChildren(svg, cardsWrap)
  document.body.dataset.orientation = state.orientation

  const overlaps = findOverlappingCards(state.layout)
  if (overlaps.length) {
    console.warn('Layout warning: overlapping cards detected', overlaps.slice(0, 10))
  }
}

// ---------------------------------------------------------------------------
// View transform: pan & zoom
// ---------------------------------------------------------------------------

function applyView(animate: boolean) {
  world.classList.toggle('smooth', animate)
  world.style.transform = `translate(${state.view.tx.toFixed(2)}px, ${state.view.ty.toFixed(2)}px) scale(${state.view.k.toFixed(4)})`
  const pct = Math.round(state.view.k * 100)
  zoomLabel.textContent = `${pct}%`
  if (animate) {
    window.setTimeout(() => world.classList.remove('smooth'), 340)
  }
}

function fitView(animate: boolean) {
  const cw = canvas.clientWidth
  const ch = canvas.clientHeight
  const b = state.layout.bounds
  const pad = cw < 640 ? 18 : 34
  // On phones the legend overlays the bottom of the canvas, so keep cards clear of it.
  const legendOverlay = cw < 760 ? legendEl.getBoundingClientRect().height + 12 : 0
  const padBottom = pad + legendOverlay
  const k = Math.min((cw - pad * 2) / b.width, (ch - pad - padBottom) / b.height, 1.08)
  const safeK = Math.max(0.04, k)
  // Keep everyone on screen, and slide the layout inside its slack so the focus
  // person (always at world origin) sits as close to dead-centre as possible.
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
  const minTx = pad - b.x * safeK
  const maxTx = cw - pad - (b.x + b.width) * safeK
  const minTy = pad - b.y * safeK
  const maxTy = ch - padBottom - (b.y + b.height) * safeK
  const targetX = cw / 2
  const targetY = (pad + ch - padBottom) / 2
  state.view = {
    k: safeK,
    tx: clamp(targetX, minTx, Math.max(minTx, maxTx)),
    ty: clamp(targetY, minTy, Math.max(minTy, maxTy)),
  }
  applyView(animate)
}

function zoomAt(sx: number, sy: number, factor: number) {
  const old = state.view
  const newK = Math.min(3.2, Math.max(0.04, old.k * factor))
  if (newK === old.k) return
  const wx = (sx - old.tx) / old.k
  const wy = (sy - old.ty) / old.k
  state.view = {
    k: newK,
    tx: sx - wx * newK,
    ty: sy - wy * newK,
  }
  applyView(false)
}

function zoomAtCenter(factor: number) {
  zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, factor)
}

function centerOnFocusAtReadableZoom() {
  // Double-click on empty canvas or "Focus" action for mobile: bring the focus card back to the centre at 100%.
  const cw = canvas.clientWidth
  const ch = canvas.clientHeight
  const k = 1
  state.view = { k, tx: cw / 2, ty: ch / 2 }
  applyView(true)
}

// ---------------------------------------------------------------------------
// Pointer gestures (mouse pan, touch pan + pinch zoom)
// ---------------------------------------------------------------------------

interface PointerPos {
  x: number
  y: number
}

const pointers = new Map<number, PointerPos>()
let lastPointerType: string | null = null
let gesture:
  | {
      type: 'pan'
      startX: number
      startY: number
      startTx: number
      startTy: number
      moved: boolean
    }
  | {
      type: 'pinch'
      startDist: number
      startMidX: number
      startMidY: number
      startK: number
      startTx: number
      startTy: number
      moved: boolean
      worldX: number
      worldY: number
    }
  | null = null

function canvasLocal(clientX: number, clientY: number): PointerPos {
  const rect = canvas.getBoundingClientRect()
  return { x: clientX - rect.left, y: clientY - rect.top }
}

function startGesture() {
  const pts = [...pointers.values()]
  if (pts.length === 1) {
    const p = canvasLocal(pts[0].x, pts[0].y)
    gesture = {
      type: 'pan',
      startX: p.x,
      startY: p.y,
      startTx: state.view.tx,
      startTy: state.view.ty,
      moved: false,
    }
  } else if (pts.length >= 2) {
    const a = canvasLocal(pts[0].x, pts[0].y)
    const b = canvasLocal(pts[1].x, pts[1].y)
    const midX = (a.x + b.x) / 2
    const midY = (a.y + b.y) / 2
    gesture = {
      type: 'pinch',
      startDist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      startMidX: midX,
      startMidY: midY,
      startK: state.view.k,
      startTx: state.view.tx,
      startTy: state.view.ty,
      moved: false,
      worldX: (midX - state.view.tx) / state.view.k,
      worldY: (midY - state.view.ty) / state.view.k,
    }
  } else {
    gesture = null
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  lastPointerType = e.pointerType
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  // Capture the pointer only when the gesture starts on empty canvas. Capturing on
  // pointerdown over a card would retarget the resulting click to the canvas and the
  // card would never receive it. If the user drags from a card, we capture on move.
  const onCard = Boolean((e.target as Element | null)?.closest?.('.card'))
  if (!onCard || pointers.size > 1) {
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }
  startGesture()
})

canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId) || !gesture) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  const pts = [...pointers.values()]
  if (gesture.type === 'pan' && pts.length === 1) {
    const p = canvasLocal(pts[0].x, pts[0].y)
    const dx = p.x - gesture.startX
    const dy = p.y - gesture.startY
    if (!gesture.moved && Math.hypot(dx, dy) > 5) {
      gesture.moved = true
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
    if (gesture.moved) {
      state.view = { k: state.view.k, tx: gesture.startTx + dx, ty: gesture.startTy + dy }
      applyView(false)
    }
  } else if (gesture.type === 'pinch' && pts.length >= 2) {
    const a = canvasLocal(pts[0].x, pts[0].y)
    const b = canvasLocal(pts[1].x, pts[1].y)
    const midX = (a.x + b.x) / 2
    const midY = (a.y + b.y) / 2
    const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
    const factor = dist / gesture.startDist
    if (!gesture.moved && (Math.abs(factor - 1) > 0.02 || Math.hypot(midX - gesture.startMidX, midY - gesture.startMidY) > 5)) {
      gesture.moved = true
    }
    if (gesture.moved) {
      const newK = Math.min(3.2, Math.max(0.04, gesture.startK * factor))
      state.view = {
        k: newK,
        tx: midX - gesture.worldX * newK,
        ty: midY - gesture.worldY * newK,
      }
      applyView(false)
    }
  }
})

function endPointer(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return
  pointers.delete(e.pointerId)
  if (gesture?.moved) suppressClickUntil = performance.now() + 120
  if (pointers.size > 0) startGesture()
  else gesture = null
}
canvas.addEventListener('pointerup', endPointer)
canvas.addEventListener('pointercancel', endPointer)
canvas.addEventListener('lostpointercapture', (e) => {
  if (pointers.has(e.pointerId)) endPointer(e)
})

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    const p = canvasLocal(e.clientX, e.clientY)
    const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0014))
    zoomAt(p.x, p.y, factor)
  },
  { passive: false },
)

// Clicking a card focuses that person. Clicks after a drag are ignored.
canvas.addEventListener('click', (e) => {
  if (performance.now() < suppressClickUntil) {
    e.preventDefault()
    e.stopPropagation()
    return
  }
  const target = e.target as Element | null
  const card = target?.closest<HTMLButtonElement>('.card')
  if (!card) return
  const id = card.dataset.id
  if (id) focusPerson(id, { openPanel: true })
})

canvas.addEventListener('dblclick', (e) => {
  const target = e.target as Element | null
  if (target?.closest('.card')) return
  fitView(true)
})

// ---------------------------------------------------------------------------
// Hover highlight
// ---------------------------------------------------------------------------

function resetHover() {
  world.classList.remove('has-hover')
  for (const el of world.querySelectorAll('.edge-hot, .is-hover, .is-neighbor')) {
    el.classList.remove('edge-hot', 'is-hover', 'is-neighbor')
  }
}

function setHover(id: string | null) {
  resetHover()
  if (!id) return
  world.classList.add('has-hover')
  const card = world.querySelector<HTMLElement>(`.card[data-id="${CSS.escape(id)}"]`)
  card?.classList.add('is-hover')
  const neighborIds = new Set<string>()
  for (const path of world.querySelectorAll<SVGPathElement>('path.edge')) {
    if (path.dataset.a === id || path.dataset.b === id) {
      path.classList.add('edge-hot')
      if (path.dataset.a && path.dataset.a !== id) neighborIds.add(path.dataset.a)
      if (path.dataset.b && path.dataset.b !== id) neighborIds.add(path.dataset.b)
    }
  }
  for (const nid of neighborIds) {
    world.querySelector<HTMLElement>(`.card[data-id="${CSS.escape(nid)}"]`)?.classList.add('is-neighbor')
  }
}

function focusPerson(id: string, opts: { openPanel?: boolean; fit?: boolean } = {}) {
  setFocus(id, opts)
  // Touch has no hover state. Keep the same relationship highlight visible after
  // a tap so the selected person's immediate family stays easy to pick out.
  if (lastPointerType === 'touch') setHover(id)
}

let hoverRaf = 0
canvas.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return
  const target = e.target as Element | null
  const card = target?.closest<HTMLElement>('.card')
  if (!card) return
  const id = card.dataset.id ?? null
  window.cancelAnimationFrame(hoverRaf)
  hoverRaf = window.requestAnimationFrame(() => setHover(id))
})
canvas.addEventListener('pointerout', (e) => {
  if (e.pointerType === 'touch') return
  const target = e.target as Element | null
  const card = target?.closest<HTMLElement>('.card')
  if (!card) return
  const related = e.relatedTarget as Element | null
  if (related && card.contains(related)) return
  window.cancelAnimationFrame(hoverRaf)
  hoverRaf = window.requestAnimationFrame(() => resetHover())
})

// ---------------------------------------------------------------------------
// Toolbar, panel, search, keyboard
// ---------------------------------------------------------------------------

$<HTMLButtonElement>('#btn-me').addEventListener('click', () => focusPerson(ROOT_ID, { openPanel: true }))
$<HTMLButtonElement>('#btn-fit').addEventListener('click', () => fitView(true))
$<HTMLButtonElement>('#btn-focus').addEventListener('click', () => centerOnFocusAtReadableZoom())
$<HTMLButtonElement>('#btn-zoom-in').addEventListener('click', () => zoomAtCenter(1.28))
$<HTMLButtonElement>('#btn-zoom-out').addEventListener('click', () => zoomAtCenter(1 / 1.28))
themeBtn.addEventListener('click', () => {
  const current = (document.body.dataset.theme as Theme | undefined) ?? 'parchment'
  const next = THEME_CYCLE[(THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length]
  localStorage.setItem('family-tree-theme', next)
  applyTheme(next)
})

detailClose.addEventListener('click', () => {
  state.panelOpen = false
  syncPanel()
})
detailBody.addEventListener('click', (e) => {
  const target = e.target as Element | null
  const link = target?.closest<HTMLElement>('[data-focus-id]')
  if (!link) return
  const id = link.dataset.focusId
  if (id) focusPerson(id, { openPanel: true })
})
panel.addEventListener('click', (e) => {
  if (e.target === panel) {
    state.panelOpen = false
    syncPanel()
  }
})

function openSearch() {
  searchResults.classList.add('open')
  searchInput.setAttribute('aria-expanded', 'true')
}
function closeSearch() {
  searchResults.classList.remove('open')
  searchInput.setAttribute('aria-expanded', 'false')
  activeSearchIndex = -1
}

function updateSearch() {
  const q = normalizeSearch(searchInput.value)
  if (!q) {
    currentSearchMatches = []
    searchResults.innerHTML = ''
    closeSearch()
    return
  }
  const matches = state.model.people
    .map((p) => ({ id: p.id, hay: normalizeSearch(`${displayName(state.model, p.id)} ${p.id}`) }))
    .filter((m) => m.hay.includes(q))
    .slice(0, 14)
    .map((m) => m.id)
  currentSearchMatches = matches
  activeSearchIndex = matches.length ? 0 : -1
  if (!matches.length) {
    searchResults.innerHTML = `<div class="search-empty">No matching person</div>`
  } else {
    searchResults.innerHTML = matches
      .map((id, i) => {
        const span = state.model.byId.get(id)?.data.born ? ` <span class="search-sub">${escapeHtml(state.model.byId.get(id)?.data.born?.match(/\d{4}/)?.[0] ?? '')}</span>` : ''
        return `<button type="button" class="search-item${i === activeSearchIndex ? ' active' : ''}" data-search-id="${escapeHtml(id)}" role="option"><span>${escapeHtml(displayName(state.model, id))}</span>${span}</button>`
      })
      .join('')
  }
  openSearch()
}

function highlightSearchItem() {
  for (const [i, el] of [...searchResults.querySelectorAll<HTMLElement>('.search-item')].entries()) {
    el.classList.toggle('active', i === activeSearchIndex)
    if (i === activeSearchIndex) el.scrollIntoView({ block: 'nearest' })
  }
}

function chooseSearch(id: string) {
  searchInput.value = ''
  closeSearch()
  focusPerson(id, { openPanel: true })
  searchInput.blur()
}

searchInput.addEventListener('input', updateSearch)
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) updateSearch()
})
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (!currentSearchMatches.length) return
    activeSearchIndex = (activeSearchIndex + 1) % currentSearchMatches.length
    highlightSearchItem()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (!currentSearchMatches.length) return
    activeSearchIndex = (activeSearchIndex - 1 + currentSearchMatches.length) % currentSearchMatches.length
    highlightSearchItem()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    if (activeSearchIndex >= 0 && currentSearchMatches[activeSearchIndex]) chooseSearch(currentSearchMatches[activeSearchIndex])
    else if (currentSearchMatches.length) chooseSearch(currentSearchMatches[0])
  } else if (e.key === 'Escape') {
    closeSearch()
    searchInput.blur()
  }
})
searchResults.addEventListener('mousedown', (e) => e.preventDefault())
searchResults.addEventListener('click', (e) => {
  const target = e.target as Element | null
  const item = target?.closest<HTMLElement>('[data-search-id]')
  if (item?.dataset.searchId) chooseSearch(item.dataset.searchId)
})
document.addEventListener('pointerdown', (e) => {
  lastPointerType = e.pointerType
  const target = e.target as Node
  if (!searchInput.parentElement?.contains(target)) closeSearch()
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.panelOpen) {
      state.panelOpen = false
      syncPanel()
    }
    closeSearch()
  } else if ((e.key === '+' || e.key === '=') && !(e.target instanceof HTMLInputElement)) {
    zoomAtCenter(1.2)
  } else if (e.key === '-' && !(e.target instanceof HTMLInputElement)) {
    zoomAtCenter(1 / 1.2)
  } else if (e.key === '0' && !(e.target instanceof HTMLInputElement)) {
    fitView(true)
  } else if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
    e.preventDefault()
    searchInput.focus()
  }
})

let resizeTimer = 0
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(() => {
    if (!state) return
    const next = detectOrientation()
    if (next !== state.orientation) {
      state.orientation = next
      setFocus(state.focusId, { openPanel: state.panelOpen, fit: true })
    }
  }, 140)
})

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

async function boot() {
  applyTheme(getTheme())
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data.json`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const raw = await res.json()
    const model = buildModel(raw)
    const initialFocus = parseHashFocus(model) ?? (model.byId.has(ROOT_ID) ? ROOT_ID : model.people[0]?.id)
    if (!initialFocus) throw new Error('The family dataset is empty.')
    const orientation = detectOrientation()
    state = {
      model,
      focusId: initialFocus,
      orientation,
      layout: layoutFamily(model, initialFocus, orientation),
      partnerKindred: partitionFamily(model, initialFocus).partnerKindred,
      view: { k: 1, tx: 0, ty: 0 },
      panelOpen: false,
    }
    state.layout = computeLayout()
    renderTree()
    detailBody.innerHTML = renderDetailHtml(model, initialFocus)
    focusNameEl.textContent = displayName(model, initialFocus)
    updateLegend()
    syncPanel()
    fitView(false)
    updateHash(initialFocus)
    document.body.classList.add('ready')
  } catch (err) {
    console.error(err)
    const message = err instanceof Error ? err.message : String(err)
    canvas.innerHTML = `<div class="error-box"><h2>Could not load the family tree</h2><p>${escapeHtml(message)}</p></div>`
  }
}

function parseHashFocus(model: FamilyModel): string | null {
  const hash = location.hash.replace(/^#/, '')
  if (!hash) return null
  let id = hash
  try {
    id = decodeURIComponent(hash)
  } catch {
    // keep raw
  }
  return model.byId.has(id) ? id : null
}

window.addEventListener('hashchange', () => {
  if (!state) return
  const id = parseHashFocus(state.model)
  if (id && id !== state.focusId) setFocus(id, { openPanel: state.panelOpen })
})

boot()
