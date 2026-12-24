import {
  ageText,
  displayName,
  extraDataEntries,
  fatherOf,
  isUnknownName,
  lifeSpan,
  motherOf,
  personGender,
  relationTo,
  ROOT_ID,
  siblingsOf,
  type FamilyModel,
} from './data'
import type { LayoutResult, RegionKey, WingKey } from './types'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value)
}

export const REGION_LABELS: Record<WingKey, string> = {
  paternal: 'Paternal side',
  maternal: 'Maternal side',
  descendants: 'Children & descendants',
  partner: "Partner's family",
}

export function regionLabel(key: WingKey, partnerKindred: boolean): string {
  if (key === 'partner' && !partnerKindred) return 'Extended family'
  return REGION_LABELS[key]
}

interface EdgeDef {
  a: string
  b: string
  kind: 'parent' | 'partner'
}

function buildEdges(model: FamilyModel): EdgeDef[] {
  const edges: EdgeDef[] = []
  const seen = new Set<string>()
  for (const p of model.people) {
    for (const par of model.parents.get(p.id) ?? []) {
      const key = `parent:${par}>${p.id}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push({ a: par, b: p.id, kind: 'parent' })
    }
  }
  // Partner/couple links: spouse and co-parent pairs.
  for (const p of model.people) {
    for (const partner of model.partners.get(p.id) ?? []) {
      const key = p.id < partner ? `partner:${p.id}|${partner}` : `partner:${partner}|${p.id}`
      if (seen.has(key)) continue
      seen.add(key)
      edges.push({ a: p.id, b: partner, kind: 'partner' })
    }
  }
  return edges
}

function curvedPath(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  kind: 'parent' | 'partner',
): string {
  const dx = bx - ax
  const dy = by - ay
  const dist = Math.hypot(dx, dy)
  if (dist < 1) return ''
  if (kind === 'partner') {
    if (dist < 190) return `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}`
    const nx = -dy / dist
    const ny = dx / dist
    // Bow couples upward when the link is mostly horizontal, otherwise to the right.
    const sign = Math.abs(dx) >= Math.abs(dy) ? (ny > 0 ? -1 : 1) : nx >= 0 ? 1 : -1
    const bow = Math.min(120, Math.max(24, dist * 0.1))
    const cx = (ax + bx) / 2 + nx * bow * sign
    const cy = (ay + by) / 2 + ny * bow * sign
    return `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`
  }
  // Gentle bow for parent-child links keeps parallel lines from lying on top of each other.
  const nx = -dy / dist
  const ny = dx / dist
  const bow = Math.min(34, dist * 0.045)
  const cx = (ax + bx) / 2 + nx * bow
  const cy = (ay + by) / 2 + ny * bow
  return `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`
}

export interface RenderContext {
  model: FamilyModel
  layout: LayoutResult
  partnerKindred: boolean
}

export function renderZonesAndEdges(ctx: RenderContext): {
  svg: SVGSVGElement
  edges: EdgeDef[]
} {
  const { model, layout } = ctx
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('id', 'edges')
  svg.setAttribute('class', 'edges')
  const b = layout.bounds
  svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`)
  svg.style.left = `${b.x}px`
  svg.style.top = `${b.y}px`
  svg.style.width = `${b.width}px`
  svg.style.height = `${b.height}px`
  svg.setAttribute('aria-hidden', 'true')

  // ----- Region background panels -----
  const zoneLayer = document.createElementNS(ns, 'g')
  zoneLayer.setAttribute('class', 'zone-layer')
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    const r = layout.regions[key]
    if (!r) continue
    const padX = 26
    const padTop = 38
    const padBottom = 26
    const rect = document.createElementNS(ns, 'rect')
    rect.setAttribute('x', String(r.minX - padX))
    rect.setAttribute('y', String(r.minY - padTop))
    rect.setAttribute('width', String(r.maxX - r.minX + padX * 2))
    rect.setAttribute('height', String(r.maxY - r.minY + padTop + padBottom))
    rect.setAttribute('rx', '26')
    rect.setAttribute('class', `zone zone-${key}`)
    zoneLayer.appendChild(rect)

    const label = document.createElementNS(ns, 'text')
    label.setAttribute('x', String(r.minX - padX + 20))
    label.setAttribute('y', String(r.minY - padTop + 26))
    label.setAttribute('class', `zone-label zone-label-${key}`)
    label.textContent = regionLabel(key, ctx.partnerKindred)
    zoneLayer.appendChild(label)
  }
  svg.appendChild(zoneLayer)

  // ----- Edges -----
  const edgeLayer = document.createElementNS(ns, 'g')
  edgeLayer.setAttribute('class', 'edge-layer')
  const edges = buildEdges(model)
  for (const e of edges) {
    const a = layout.persons.get(e.a)
    const c = layout.persons.get(e.b)
    if (!a || !c) continue
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', curvedPath(a.x, a.y, c.x, c.y, e.kind))
    path.setAttribute('class', `edge edge-${e.kind}`)
    path.dataset.a = e.a
    path.dataset.b = e.b
    path.dataset.kind = e.kind
    edgeLayer.appendChild(path)
  }
  svg.appendChild(edgeLayer)
  return { svg, edges }
}

export function renderCards(ctx: RenderContext): DocumentFragment {
  const { model, layout } = ctx
  const frag = document.createDocumentFragment()
  const ordered = [...layout.persons.values()].sort((a, b) => a.y - b.y || a.x - b.x)
  // How many generations away from the focus each region spans; used to give
  // distant ancestors and deeper descendants a smaller, lighter card.
  const maxLayerByRegion = new Map<RegionKey, number>()
  for (const q of layout.persons.values()) {
    maxLayerByRegion.set(q.region, Math.max(maxLayerByRegion.get(q.region) ?? 0, q.layer))
  }
  for (const p of ordered) {
    const person = model.byId.get(p.id)
    if (!person) continue
    const name = displayName(model, p.id)
    const gender = personGender(model, p.id)
    const unknown = isUnknownName(model, p.id)
    const span = lifeSpan(model, p.id)
    const maxLayer = maxLayerByRegion.get(p.region) ?? 0
    const depth =
      p.region === 'center'
        ? 0
        : p.region === 'paternal' || p.region === 'maternal'
          ? maxLayer - p.layer
          : p.layer
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = [
      'card',
      `region-${p.region}`,
      `gender-${gender}`,
      `depth-${Math.min(depth, 4)}`,
      `layer-${p.layer}`,
      unknown ? 'is-unknown' : '',
      p.id === layout.focusId ? 'is-focus' : '',
    ]
      .filter(Boolean)
      .join(' ')
    btn.dataset.id = p.id
    btn.style.left = `${p.x - p.width / 2}px`
    btn.style.top = `${p.y - p.height / 2}px`
    btn.style.width = `${p.width}px`
    btn.style.height = `${p.height}px`
    btn.title = `${name}${span ? ` · ${span}` : ''}`

    const first = (person.data['first name'] ?? '').trim()
    const last = (person.data['last name'] ?? '').trim()
    const clean = (s: string) => s.replace(/^-+\?-*$/g, '').trim()
    const fName = clean(first)
    const lName = clean(last)
    const nameHtml = unknown
      ? `<span class="card-name">Unknown</span>${lName ? `<span class="card-name-last"> ${escapeHtml(lName)}</span>` : ''}`
      : `<span class="card-name">${escapeHtml(fName)}${lName ? ` <span class="card-name-last">${escapeHtml(lName)}</span>` : ''}</span>`

    btn.setAttribute(
      'aria-label',
      `${name}${span ? `, ${span}` : ''}. ${p.region === 'center' ? 'Focused person' : regionLabel(p.region as WingKey, ctx.partnerKindred)}. Click to center and open details.`,
    )
    btn.innerHTML = `
      <span class="card-main">${nameHtml}</span>
      <span class="card-sub">${span ? escapeHtml(span) : '<span class="muted">Dates unknown</span>'}</span>
      ${p.id === layout.focusId ? '<span class="card-focus-badge">Focus</span>' : ''}
    `
    frag.appendChild(btn)
  }
  return frag
}

export interface DetailRef {
  id: string
  name: string
  span: string
  note?: string
}

function relationList(title: string, refs: DetailRef[], emptyText: string): string {
  const items = refs.length
    ? refs
        .map(
          (r) => `
        <button type="button" class="rel-link" data-focus-id="${escapeAttr(r.id)}">
          <span class="rel-name">${escapeHtml(r.name)}</span>
          ${r.span ? `<span class="rel-sub">${escapeHtml(r.span)}</span>` : ''}
          ${r.note ? `<span class="rel-note">${escapeHtml(r.note)}</span>` : ''}
        </button>`,
        )
        .join('')
    : `<p class="rel-empty">${escapeHtml(emptyText)}</p>`
  return `
    <section class="detail-section">
      <h3>${escapeHtml(title)}</h3>
      <div class="rel-list">${items}</div>
    </section>`
}

function refsFor(model: FamilyModel, ids: string[]): DetailRef[] {
  return ids.map((id) => ({
    id,
    name: displayName(model, id),
    span: lifeSpan(model, id),
  }))
}

function labelize(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function linkify(value: string): string {
  const escaped = escapeHtml(value)
  return escaped.replace(/(https?:\/\/[^\s<]+)/g, (url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
  })
}

export function renderDetailHtml(model: FamilyModel, focusId: string): string {
  const p = model.byId.get(focusId)
  if (!p) return ''
  const name = displayName(model, focusId)
  const gender = personGender(model, focusId)
  const span = lifeSpan(model, focusId)
  const age = ageText(model, focusId)
  const rootName = displayName(model, ROOT_ID)
  const relation = focusId === ROOT_ID ? 'Root of this tree · you' : relationTo(model, ROOT_ID, focusId)

  const chips: string[] = []
  if (gender === 'M') chips.push('<span class="chip chip-m">Male</span>')
  else if (gender === 'F') chips.push('<span class="chip chip-f">Female</span>')
  else chips.push('<span class="chip chip-u">Gender unknown</span>')
  if (span) chips.push(`<span class="chip">${escapeHtml(span)}</span>`)
  if (age) chips.push(`<span class="chip">${escapeHtml(age)}</span>`)

  const facts: Array<[string, string]> = []
  if (p.data.born) facts.push(['Born', p.data.born])
  if (p.data.died) facts.push(['Died', p.data.died])
  if (age) facts.push(['Age', age])
  if (p.data.job) facts.push(['Occupation', p.data.job])
  for (const [key, value] of extraDataEntries(p.data)) facts.push([labelize(key), value])

  const factsHtml = facts.length
    ? `<section class="detail-section">
        <h3>Life & records</h3>
        <dl class="facts">${facts
          .map(
            ([k, v]) =>
              `<div class="fact"><dt>${escapeHtml(k)}</dt><dd>${linkify(v).replace(/\n/g, '<br />')}</dd></div>`,
          )
          .join('')}</dl>
      </section>`
    : ''

  const notesHtml = p.data.notes
    ? `<section class="detail-section">
        <h3>Notes</h3>
        <p class="notes">${escapeHtml(p.data.notes).replace(/\n/g, '<br />')}</p>
      </section>`
    : ''

  const parents = model.parents.get(focusId) ?? []
  const partners = model.partners.get(focusId) ?? []
  const children = model.children.get(focusId) ?? []
  const siblings = siblingsOf(model, focusId)
  const father = fatherOf(model, focusId)
  const mother = motherOf(model, focusId)
  const parentRefs = refsFor(model, parents).map((r) => ({
    ...r,
    note: r.id === father ? 'Father' : r.id === mother ? 'Mother' : 'Parent',
  }))
  const partnerRefs = refsFor(model, partners).map((r) => ({
    ...r,
    note: (model.spouses.get(focusId) ?? []).includes(r.id) ? 'Spouse / partner' : 'Co-parent',
  }))

  return `
    <div class="detail-head">
      <p class="eyebrow">${escapeHtml(relation)}</p>
      <h2 id="detail-name">${escapeHtml(name)}</h2>
      <div class="chips">${chips.join('')}</div>
    </div>
    ${factsHtml}
    ${notesHtml}
    ${relationList('Parents', parentRefs, 'Parents not recorded in the current data.')}
    ${relationList('Partner(s)', partnerRefs, 'No partner recorded.')}
    ${relationList('Children', refsFor(model, children), 'No children recorded.')}
    ${relationList('Siblings', refsFor(model, siblings), 'No siblings recorded.')}
    <p class="detail-footnote">Click a relative to re-center the tree on them. In your tree, ${escapeHtml(name)} is: <strong>${escapeHtml(relation)}</strong>${focusId === ROOT_ID ? '' : ` of ${escapeHtml(rootName)}`}.</p>
  `
}

export function regionDescription(key: RegionKey): string {
  switch (key) {
    case 'center':
      return 'Focus person'
    case 'paternal':
      return 'Paternal side'
    case 'maternal':
      return 'Maternal side'
    case 'descendants':
      return 'Children & descendants'
    case 'partner':
      return 'Partner / extended family'
  }
}
