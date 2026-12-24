import type { FamilyModel } from './data'
import { partitionFamily } from './partition'
import type {
  LayoutResult,
  Orientation,
  PlacedPerson,
  RegionBounds,
  RegionKey,
  WingKey,
} from './types'

export const CARD_WIDTH = 136
export const CARD_HEIGHT = 58

const PARTNER_GAP = 8
const CROSS_GAP = 18
const DEPTH_GAP_LANDSCAPE = 62
/** On a portrait screen each generation layer wraps into a narrow grid so the tree grows up/down, not sideways. */
const PORTRAIT_COLS = 4
const PORTRAIT_ROW_GAP = 12
const PORTRAIT_LAYER_GAP = 46
/** On landscape screens, dense generations of the sideways wings wrap into columns of about this height. */
const LANDSCAPE_COL_TARGET = 820
/** Descendant wings on landscape screens wrap into grids of this many blocks wide. */
const LANDSCAPE_DESC_COLS = 6
const LANDSCAPE_DESC_LAYER_GAP = 52
const CENTER_GAP_X = 78
const CENTER_GAP_Y = 66
const TOP_LANE_GAP = 54
const BOTTOM_LANE_GAP = 48
const COLLISION_PADDING = 16

type Direction = 'left' | 'right' | 'up' | 'down-desc' | 'down-anc'

interface RawPerson {
  id: string
  x: number
  y: number
  blockId: string
  layer: number
}

interface WingRaw {
  key: WingKey
  people: RawPerson[]
  bounds: Bounds
  primary?: { x: number; y: number }
  /** Mean x/y of the people in the layer nearest to the focus (the first layer for descendant wings). */
  rootCenter?: { x: number; y: number }
}

interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

interface Block {
  id: string
  members: string[]
  layer: number
  extent: number
  v: number
  u: number
}

class UnionFind {
  private parent = new Map<string, string>()
  add(id: string) {
    if (!this.parent.has(id)) this.parent.set(id, id)
  }
  find(id: string): string {
    let root = id
    while (this.parent.get(root) !== root) root = this.parent.get(root)!
    let cur = id
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur)!
      this.parent.set(cur, root)
      cur = next
    }
    return root
  }
  union(a: string, b: string) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(rb, ra)
  }
}

function boundsOfPeople(people: Array<{ x: number; y: number }>): Bounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of people) {
    minX = Math.min(minX, p.x - CARD_WIDTH / 2)
    maxX = Math.max(maxX, p.x + CARD_WIDTH / 2)
    minY = Math.min(minY, p.y - CARD_HEIGHT / 2)
    maxY = Math.max(maxY, p.y + CARD_HEIGHT / 2)
  }
  if (!people.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  return { minX, minY, maxX, maxY }
}

/**
 * Lay out one wing in local "generation layer" coordinates.
 * The cross axis is the axis along which siblings/cousins are spread, the depth axis is generations.
 */
function layoutWingRaw(
  model: FamilyModel,
  key: WingKey,
  memberSet: Set<string>,
  focusGen: number,
  orientation: Orientation,
  primaryId: string | undefined,
): WingRaw | null {
  const members = model.people.map((p) => p.id).filter((id) => memberSet.has(id))
  if (!members.length) return null

  const memberLookup = new Set(members)

  const direction: Direction =
    orientation === 'landscape'
      ? key === 'paternal' || key === 'partner'
        ? 'left'
        : key === 'maternal'
          ? 'right'
          : 'down-desc'
      : key === 'paternal' || key === 'partner'
        ? 'up'
        : key === 'descendants'
          ? 'down-desc'
          : 'down-anc'
  const isVerticalWing = direction === 'up' || direction === 'down-desc' || direction === 'down-anc'
  // Horizontal wings (left/right) grow along the card width; vertical wings (up/down) grow along the card height.
  // "Cross" is the axis along which cards in the same generation are spread.
  const crossCard = isVerticalWing ? CARD_WIDTH : CARD_HEIGHT
  const crossPitch = crossCard + PARTNER_GAP

  // Partnership blocks = connected components of spouse/co-parent links inside the wing.
  const uf = new UnionFind()
  for (const id of members) uf.add(id)
  for (const id of members) {
    for (const partner of model.partners.get(id) ?? []) {
      if (memberLookup.has(partner)) uf.union(id, partner)
    }
  }
  const componentMap = new Map<string, string[]>()
  for (const id of members) {
    const root = uf.find(id)
    const list = componentMap.get(root) ?? []
    list.push(id)
    componentMap.set(root, list)
  }

  const generations = members.map((id) => (model.generation.get(id) ?? 0) - focusGen)
  const usedGens = [...new Set(generations)].sort((a, b) => a - b)
  const layerOfGen = new Map<number, number>()
  usedGens.forEach((g, i) => layerOfGen.set(g, i))
  const layerCount = usedGens.length

  const blocks: Block[] = []
  const blockOf = new Map<string, Block>()
  for (const [, compMembers] of componentMap) {
    // Keep data order, but put the first-listed (usually bloodline) person first.
    compMembers.sort((a, b) => (model.index.get(a) ?? 0) - (model.index.get(b) ?? 0))
    // All partners should share a generation; use the median-ish (first) generation defensively.
    const genValues = compMembers.map((id) => (model.generation.get(id) ?? 0) - focusGen)
    genValues.sort((a, b) => a - b)
    const gen = genValues[Math.floor(genValues.length / 2)]
    const layer = layerOfGen.get(gen) ?? 0
    const extent = compMembers.length * crossCard + (compMembers.length - 1) * PARTNER_GAP
    const block: Block = {
      id: `b:${key}:${compMembers.join('+')}`,
      members: compMembers,
      layer,
      extent,
      v: 0,
      u: layer,
    }
    blocks.push(block)
    for (const id of compMembers) blockOf.set(id, block)
  }

  // Block-level parent/child links.
  const parentBlocks = new Map<Block, Set<Block>>()
  const childBlocks = new Map<Block, Set<Block>>()
  for (const b of blocks) {
    parentBlocks.set(b, new Set())
    childBlocks.set(b, new Set())
  }
  for (const childId of members) {
    const childBlock = blockOf.get(childId)!
    for (const parentId of model.parents.get(childId) ?? []) {
      if (!memberLookup.has(parentId)) continue
      const parentBlock = blockOf.get(parentId)!
      if (parentBlock === childBlock) continue
      childBlocks.get(parentBlock)!.add(childBlock)
      parentBlocks.get(childBlock)!.add(parentBlock)
    }
  }
  const childrenList = (b: Block) =>
    [...childBlocks.get(b)!].sort((x, y) => minMemberIndex(model, x) - minMemberIndex(model, y))
  const parentsList = (b: Block) =>
    [...parentBlocks.get(b)!].sort((x, y) => minMemberIndex(model, x) - minMemberIndex(model, y))

  // ----- Initial ordering: DFS from root blocks (blocks with no parents inside the wing). -----
  const layers: Block[][] = Array.from({ length: layerCount }, () => [])
  const visited = new Set<Block>()
  const visit = (b: Block) => {
    if (visited.has(b)) return
    visited.add(b)
    layers[b.layer].push(b)
    for (const child of childrenList(b)) visit(child)
  }
  const roots = blocks
    .filter((b) => parentBlocks.get(b)!.size === 0)
    .sort((a, b) => a.layer - b.layer || minMemberIndex(model, a) - minMemberIndex(model, b))
  for (const root of roots) visit(root)
  for (const b of blocks) visit(b)

  // ----- Barycenter sweeps to reduce edge crossings. -----
  for (let sweep = 0; sweep < 14; sweep++) {
    const downward = sweep % 2 === 0
    const range = downward
      ? Array.from({ length: layerCount - 1 }, (_, i) => i + 1)
      : Array.from({ length: layerCount - 1 }, (_, i) => layerCount - 2 - i)
    for (const l of range) {
      if (l < 0 || l >= layerCount) continue
      const refLayer = downward ? l - 1 : l + 1
      if (refLayer < 0 || refLayer >= layerCount) continue
      const refPos = new Map<Block, number>()
      layers[refLayer].forEach((b, i) => refPos.set(b, i))
      const currentPos = new Map<Block, number>()
      layers[l].forEach((b, i) => currentPos.set(b, i))
      const keys = new Map<Block, number>()
      for (const b of layers[l]) {
        const neighbors = (downward ? parentsList(b) : childrenList(b)).filter((n) => refPos.has(n))
        if (neighbors.length) {
          const avg = neighbors.reduce((sum, n) => sum + refPos.get(n)!, 0) / neighbors.length
          keys.set(b, avg)
        } else {
          keys.set(b, currentPos.get(b)!)
        }
      }
      layers[l].sort((a, b) => (keys.get(a)! - keys.get(b)!) || (currentPos.get(a)! - currentPos.get(b)!))
    }
  }

  // ----- Cross-axis coordinates: stress relaxation with non-overlap constraints (PAVA). -----
  const blockGap = CROSS_GAP
  const halfExtent = (b: Block) => b.extent / 2
  for (const layer of layers) {
    const total =
      layer.reduce((sum, b) => sum + b.extent, 0) + blockGap * Math.max(0, layer.length - 1)
    let cursor = -total / 2
    for (const b of layer) {
      b.v = cursor + halfExtent(b)
      cursor += b.extent + blockGap
    }
  }

  const allBlocks = blocks
  for (let iter = 0; iter < 260; iter++) {
    const layerMean = new Map<number, number>()
    for (let l = 0; l < layerCount; l++) {
      const layer = layers[l]
      if (!layer.length) continue
      layerMean.set(l, layer.reduce((sum, b) => sum + b.v, 0) / layer.length)
    }
    const targets = new Map<Block, number>()
    for (const b of allBlocks) {
      const neighbors = new Set<Block>([...parentsList(b), ...childrenList(b)])
      let sum = 0
      let weight = 0
      for (const n of neighbors) {
        sum += n.v
        weight += 1
      }
      // Blocks with no relatives inside the wing (e.g. childless siblings of the focus)
      // follow the centre of their own generation row instead of being left behind.
      const target = weight > 0 ? sum / weight : (layerMean.get(b.layer) ?? b.v)
      targets.set(b, b.v + 0.55 * (target - b.v))
    }
    for (const layer of layers) {
      if (!layer.length) continue
      const prefix: number[] = []
      const wanted: number[] = []
      for (let i = 0; i < layer.length; i++) {
        if (i === 0) prefix.push(0)
        else {
          const prev = layer[i - 1]
          const cur = layer[i]
          prefix.push(prefix[i - 1] + halfExtent(prev) + blockGap + halfExtent(cur))
        }
        wanted.push(targets.get(layer[i])! - prefix[i])
      }
      // Pool adjacent violators: enforce wantedZ nondecreasing with minimal squared displacement.
      const values: number[] = []
      const weights: number[] = []
      const counts: number[] = []
      for (let i = 0; i < layer.length; i++) {
        values.push(wanted[i])
        weights.push(wanted[i])
        counts.push(1)
        while (values.length > 1 && values[values.length - 2] > values[values.length - 1]) {
          const v1 = values.pop()!
          const w1 = weights.pop()!
          const c1 = counts.pop()!
          const v2 = values.pop()!
          const w2 = weights.pop()!
          const c2 = counts.pop()!
          const c = c1 + c2
          values.push((v1 * c1 + v2 * c2) / c)
          weights.push((w1 * c1 + w2 * c2) / c)
          counts.push(c)
        }
      }
      let pos = 0
      for (let k = 0; k < values.length; k++) {
        for (let j = 0; j < counts[k]; j++) {
          const b = layer[pos + j]
          b.v = values[k] + prefix[pos + j]
        }
        pos += counts[k]
      }
    }
  }

  // ----- Map local (layer, cross) into world coordinates for the wing's direction. -----
  const last = layerCount - 1
  const rawPeople: RawPerson[] = []

  if (isVerticalWing) {
    // Vertical wings (up/down): generations stack vertically and each generation
    // wraps into a grid so the wing stays a tall, narrow column instead of one huge strip.
    const cols = orientation === 'portrait' ? PORTRAIT_COLS : LANDSCAPE_DESC_COLS
    const layerGap = orientation === 'portrait' ? PORTRAIT_LAYER_GAP : LANDSCAPE_DESC_LAYER_GAP
    const rowPitch = CARD_HEIGHT + PORTRAIT_ROW_GAP
    const layerInfo = layers.map((layer) => {
      const rows = Math.max(1, Math.ceil(layer.length / cols))
      return {
        bandHeight: rows * CARD_HEIGHT + (rows - 1) * PORTRAIT_ROW_GAP,
      }
    })
    const topToBottom =
      direction === 'down-anc'
        ? Array.from({ length: layerCount }, (_, i) => last - i)
        : Array.from({ length: layerCount }, (_, i) => i)
    const totalHeight =
      layerInfo.reduce((sum, info) => sum + info.bandHeight, 0) +
      layerGap * Math.max(0, layerCount - 1)
    let cursorY = direction === 'up' ? -totalHeight : 0
    for (const l of topToBottom) {
      const layer = layers[l]
      for (let start = 0; start < layer.length; start += cols) {
        const rowBlocks = layer.slice(start, start + cols)
        const rowIndex = Math.floor(start / cols)
        const rowWidth =
          rowBlocks.reduce((sum, b) => sum + b.extent, 0) + CROSS_GAP * Math.max(0, rowBlocks.length - 1)
        let cursorX = -rowWidth / 2
        for (const b of rowBlocks) {
          const bx = cursorX + b.extent / 2
          const by = cursorY + rowIndex * rowPitch + CARD_HEIGHT / 2
          for (let i = 0; i < b.members.length; i++) {
            const id = b.members[i]
            const x = bx + (i - (b.members.length - 1) / 2) * crossPitch
            rawPeople.push({ id, x, y: by, blockId: b.id, layer: b.layer })
          }
          cursorX += b.extent + CROSS_GAP
        }
      }
      cursorY += layerInfo[l].bandHeight + layerGap
    }
  } else if (orientation === 'landscape') {
    // Sideways wings (left/right): generations extend sideways; dense generations
    // wrap into extra depth columns so the whole tree stays compact on a wide screen.
    const splitLayer = (layer: Block[], cols: number): Block[][] => {
      if (cols <= 1) return [layer]
      const total =
        layer.reduce((sum, b) => sum + b.extent, 0) + CROSS_GAP * Math.max(0, layer.length - 1)
      const target = total / cols
      const columns: Block[][] = []
      let idx = 0
      for (let c = 0; c < cols; c++) {
        const remainingCols = cols - c
        const col: Block[] = []
        let extent = 0
        while (idx < layer.length - (remainingCols - 1)) {
          const b = layer[idx]
          const add = col.length ? CROSS_GAP + b.extent : b.extent
          if (col.length > 0 && remainingCols > 1 && extent + add > target + 1e-6) break
          col.push(b)
          extent += add
          idx++
        }
        columns.push(col)
      }
      return columns
    }
    const layerInfo = layers.map((layer) => {
      const totalExtent =
        layer.reduce((sum, b) => sum + b.extent, 0) + CROSS_GAP * Math.max(0, layer.length - 1)
      const cols = Math.min(
        Math.max(1, layer.length),
        Math.max(1, Math.ceil(totalExtent / LANDSCAPE_COL_TARGET)),
      )
      return {
        cols,
        columns: splitLayer(layer, cols),
        bandWidth: cols * CARD_WIDTH + (cols - 1) * DEPTH_GAP_LANDSCAPE,
      }
    })
    const sign = direction === 'left' ? -1 : 1
    let cursorX = 0
    // Youngest generation (layer `last`) is placed nearest the centre; older ones extend outwards.
    for (let step = 0; step < layerCount; step++) {
      const l = last - step
      const info = layerInfo[l]
      const bandStart = sign < 0 ? cursorX - info.bandWidth : cursorX
      cursorX =
        sign < 0 ? bandStart - DEPTH_GAP_LANDSCAPE : bandStart + info.bandWidth + DEPTH_GAP_LANDSCAPE
      // Each generation is packed tightly and centred on the wing's horizontal axis,
      // so wrapping actually compacts the wing instead of keeping old gaps.
      for (let j = 0; j < info.columns.length; j++) {
        const colBlocks = info.columns[j]
        if (!colBlocks.length) continue
        const colX = bandStart + CARD_WIDTH / 2 + j * (CARD_WIDTH + DEPTH_GAP_LANDSCAPE)
        const colExtent =
          colBlocks.reduce((sum, b) => sum + b.extent, 0) + CROSS_GAP * Math.max(0, colBlocks.length - 1)
        let yCursor = -colExtent / 2
        for (const b of colBlocks) {
          const blockCenterY = yCursor + b.extent / 2
          for (let i = 0; i < b.members.length; i++) {
            const id = b.members[i]
            const y = blockCenterY + (i - (b.members.length - 1) / 2) * crossPitch
            rawPeople.push({ id, x: colX, y, blockId: b.id, layer: b.layer })
          }
          yCursor += b.extent + CROSS_GAP
        }
      }
    }
  }

  const bounds = boundsOfPeople(rawPeople)
  const primaryRaw = primaryId ? rawPeople.find((p) => p.id === primaryId) : undefined
  const primary = primaryRaw ? { x: primaryRaw.x, y: primaryRaw.y } : undefined

  // For descendant wings the root layer is the layer closest to the focus (layer 0).
  // For ancestor wings it is the youngest layer (the last layer).
  const rootLayer =
    direction === 'down-desc' ? 0 : direction === 'down-anc' ? last : direction === 'up' ? last : last
  const rootPeople = rawPeople.filter((p) => p.layer === rootLayer)
  const rootSource = rootPeople.length ? rootPeople : rawPeople
  const rootCenter = {
    x: rootSource.reduce((s, p) => s + p.x, 0) / rootSource.length,
    y: rootSource.reduce((s, p) => s + p.y, 0) / rootSource.length,
  }

  return { key, people: rawPeople, bounds, primary, rootCenter }
}

function minMemberIndex(model: FamilyModel, b: Block): number {
  let min = Infinity
  for (const id of b.members) min = Math.min(min, model.index.get(id) ?? Infinity)
  return min
}

function shiftWing(wing: WingRaw, dx: number, dy: number) {
  for (const p of wing.people) {
    p.x += dx
    p.y += dy
  }
  wing.bounds.minX += dx
  wing.bounds.maxX += dx
  wing.bounds.minY += dy
  wing.bounds.maxY += dy
  if (wing.primary) {
    wing.primary.x += dx
    wing.primary.y += dy
  }
  if (wing.rootCenter) {
    wing.rootCenter.x += dx
    wing.rootCenter.y += dy
  }
}

function cardRect(p: { x: number; y: number }): Bounds {
  return {
    minX: p.x - CARD_WIDTH / 2,
    minY: p.y - CARD_HEIGHT / 2,
    maxX: p.x + CARD_WIDTH / 2,
    maxY: p.y + CARD_HEIGHT / 2,
  }
}

function findCollisions(a: WingRaw, b: WingRaw, pad: number): Array<[RawPerson, RawPerson]> {
  const out: Array<[RawPerson, RawPerson]> = []
  const bRects = b.people.map((p) => ({ p, r: cardRect(p) }))
  for (const pa of a.people) {
    const ra = cardRect(pa)
    for (const { p: pb, r: rb } of bRects) {
      if (
        ra.minX < rb.maxX + pad &&
        ra.maxX > rb.minX - pad &&
        ra.minY < rb.maxY + pad &&
        ra.maxY > rb.minY - pad
      ) {
        out.push([pa, pb])
      }
    }
  }
  return out
}

/** Nudge wings outward only as much as needed so no two cards collide. */
function resolveWingCollisions(wings: WingRaw[], orientation: Orientation) {
  const movable: Record<WingKey, Array<'left' | 'right' | 'up' | 'down'>> =
    orientation === 'landscape'
      ? { paternal: ['left'], maternal: ['right'], partner: ['up'], descendants: ['down'] }
      : { paternal: ['up', 'left'], partner: ['up', 'right'], maternal: ['down', 'left'], descendants: ['down', 'right'] }

  for (let pass = 0; pass < 80; pass++) {
    let changed = false
    for (let i = 0; i < wings.length && !changed; i++) {
      for (let j = i + 1; j < wings.length && !changed; j++) {
        const A = wings[i]
        const B = wings[j]
        const collisions = findCollisions(A, B, COLLISION_PADDING)
        if (!collisions.length) continue
        const candidates: Array<{ wing: WingRaw; dx: number; dy: number }> = []

        for (const wing of [A, B]) {
          for (const dir of movable[wing.key]) {
            if (dir === 'left' || dir === 'right') {
              let delta = dir === 'right' ? -Infinity : Infinity
              let valid = true
              for (const [pa, pb] of collisions) {
                const wa = wing === A ? pa : pb
                const ob = wing === A ? pb : pa
                const rw = cardRect(wa)
                const ro = cardRect(ob)
                // Only pairs whose vertical extents overlap matter for horizontal separation.
                if (rw.minY >= ro.maxY + COLLISION_PADDING || rw.maxY <= ro.minY - COLLISION_PADDING) continue
                if (dir === 'right') delta = Math.max(delta, ro.maxX + COLLISION_PADDING - rw.minX)
                else delta = Math.min(delta, ro.minX - COLLISION_PADDING - rw.maxX)
              }
              if (valid && delta !== Infinity && delta !== -Infinity && Math.sign(delta) === (dir === 'right' ? 1 : -1)) {
                candidates.push({ wing, dx: delta, dy: 0 })
              }
            } else {
              let delta = dir === 'down' ? -Infinity : Infinity
              for (const [pa, pb] of collisions) {
                const wa = wing === A ? pa : pb
                const ob = wing === A ? pb : pa
                const rw = cardRect(wa)
                const ro = cardRect(ob)
                if (rw.minX >= ro.maxX + COLLISION_PADDING || rw.maxX <= ro.minX - COLLISION_PADDING) continue
                if (dir === 'down') delta = Math.max(delta, ro.maxY + COLLISION_PADDING - rw.minY)
                else delta = Math.min(delta, ro.minY - COLLISION_PADDING - rw.maxY)
              }
              if (delta !== Infinity && delta !== -Infinity && Math.sign(delta) === (dir === 'down' ? 1 : -1)) {
                candidates.push({ wing, dx: 0, dy: delta })
              }
            }
          }
        }
        if (!candidates.length) continue
        candidates.sort((c1, c2) => Math.abs(c1.dx + c1.dy) - Math.abs(c2.dx + c2.dy))
        const best = candidates[0]
        shiftWing(best.wing, best.dx, best.dy)
        changed = true
      }
    }
    if (!changed) break
  }
}

function cloneWing(w: WingRaw): WingRaw {
  return {
    ...w,
    people: w.people.map((p) => ({ ...p })),
    bounds: { ...w.bounds },
    primary: w.primary ? { ...w.primary } : undefined,
    rootCenter: w.rootCenter ? { ...w.rootCenter } : undefined,
  }
}

/**
 * Place the four wings for a portrait screen. Several stackings are tried and the
 * one that gives the largest all-visible fit on a phone-shaped viewport wins.
 */
function placePortraitWings(
  rawWings: Partial<Record<WingKey, WingRaw>>,
  centerBounds: Bounds,
  topStack: boolean,
  bottomStack: boolean,
): Partial<Record<WingKey, WingRaw>> {
  const placed: Partial<Record<WingKey, WingRaw>> = {}
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    const w = rawWings[key]
    if (w) placed[key] = cloneWing(w)
  }
  const topEdgeY = centerBounds.minY - CENTER_GAP_Y
  const bottomEdgeY = centerBounds.maxY + CENTER_GAP_Y
  const P = placed.paternal
  const S = placed.partner
  const M = placed.maternal
  const D = placed.descendants

  const centreX = (w: WingRaw) => (w.bounds.minX + w.bounds.maxX) / 2

  // Top: paternal branch above the focus. Partner's family sits beside it, or above it when stacked.
  if (P) {
    shiftWing(P, -centreX(P), topEdgeY - P.bounds.maxY)
  }
  if (S) {
    if (topStack && P) {
      shiftWing(S, -centreX(S), P.bounds.minY - TOP_LANE_GAP - S.bounds.maxY)
    } else if (P) {
      shiftWing(S, P.bounds.maxX + TOP_LANE_GAP - S.bounds.minX, topEdgeY - S.bounds.maxY)
    } else {
      shiftWing(S, -centreX(S), topEdgeY - S.bounds.maxY)
    }
  }

  // Bottom: maternal branch and descendants below the focus, side by side or stacked.
  if (bottomStack && M && D) {
    shiftWing(M, -centreX(M), bottomEdgeY - M.bounds.minY)
    shiftWing(D, -centreX(D), M.bounds.maxY + BOTTOM_LANE_GAP - D.bounds.minY)
  } else {
    if (M) shiftWing(M, -centreX(M), bottomEdgeY - M.bounds.minY)
    if (D) shiftWing(D, -centreX(D), bottomEdgeY - D.bounds.minY)
    if (M && D) {
      const gap = BOTTOM_LANE_GAP
      const total = M.bounds.maxX - M.bounds.minX + gap + (D.bounds.maxX - D.bounds.minX)
      const left = -total / 2
      const mWidth = M.bounds.maxX - M.bounds.minX
      shiftWing(M, left - M.bounds.minX, 0)
      shiftWing(D, left + mWidth + gap - D.bounds.minX, 0)
    }
  }
  return placed
}

function placedBounds(
  wings: Partial<Record<WingKey, WingRaw>>,
  centerBounds: Bounds,
): Bounds {
  const b = { ...centerBounds }
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    const w = wings[key]
    if (!w) continue
    b.minX = Math.min(b.minX, w.bounds.minX)
    b.minY = Math.min(b.minY, w.bounds.minY)
    b.maxX = Math.max(b.maxX, w.bounds.maxX)
    b.maxY = Math.max(b.maxY, w.bounds.maxY)
  }
  return b
}

function regionFromPeople(
  people: Array<{ x: number; y: number }>,
): RegionBounds | null {
  if (!people.length) return null
  const b = boundsOfPeople(people)
  return { key: 'center', minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY }
}

export function layoutFamily(
  model: FamilyModel,
  focusId: string,
  orientation: Orientation,
): LayoutResult {
  const partition = partitionFamily(model, focusId)
  const focusGen = model.generation.get(focusId) ?? 0

  const placed = new Map<string, PlacedPerson>()
  const order: string[] = []

  const put = (id: string, x: number, y: number, region: RegionKey, blockId: string, layer: number) => {
    placed.set(id, {
      id,
      x,
      y,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      region,
      blockId,
      layer,
    })
    order.push(id)
  }

  // ----- Centre block: focus person at (0,0), partners beside them. -----
  put(focusId, 0, 0, 'center', 'center', 0)
  const focusPartners = model.partners.get(focusId) ?? []
  focusPartners.forEach((pid, i) => {
    put(pid, (i + 1) * (CARD_WIDTH + PARTNER_GAP), 0, 'center', 'center', 0)
  })
  const centerBounds = boundsOfPeople(order.map((id) => placed.get(id)!))

  // ----- Build raw wings. -----
  const rawWings: Partial<Record<WingKey, WingRaw>> = {}
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    const raw = layoutWingRaw(
      model,
      key,
      partition.wings[key],
      focusGen,
      orientation,
      partition.primary[key],
    )
    if (raw) rawWings[key] = raw
  }

  // ----- Place wings around the centre. -----
  if (orientation === 'landscape') {
    const P = rawWings.paternal
    if (P) {
      shiftWing(P, centerBounds.minX - CENTER_GAP_X - P.bounds.maxX, -(P.primary?.y ?? (P.bounds.minY + P.bounds.maxY) / 2))
    }
    const M = rawWings.maternal
    if (M) {
      shiftWing(M, centerBounds.maxX + CENTER_GAP_X - M.bounds.minX, -(M.primary?.y ?? (M.bounds.minY + M.bounds.maxY) / 2))
    }
    const S = rawWings.partner
    if (S) {
      shiftWing(S, -(S.bounds.minX + S.bounds.maxX) / 2, centerBounds.minY - CENTER_GAP_Y - S.bounds.maxY)
    }
    const D = rawWings.descendants
    if (D) {
      const rootX = D.rootCenter?.x ?? (D.bounds.minX + D.bounds.maxX) / 2
      shiftWing(D, -rootX, centerBounds.maxY + CENTER_GAP_Y - D.bounds.minY)
    }
    const list = [P, M, S, D].filter((w): w is WingRaw => Boolean(w))
    resolveWingCollisions(list, orientation)
  } else {
    // Portrait: try side-by-side and stacked variants for the top/bottom lanes and
    // keep whichever fills a tall phone viewport best (largest all-visible scale).
    const hasTopPair = Boolean(rawWings.paternal && rawWings.partner)
    const hasBottomPair = Boolean(rawWings.maternal && rawWings.descendants)
    let best: { wings: Partial<Record<WingKey, WingRaw>>; score: number } | null = null
    for (const topStack of hasTopPair ? [false, true] : [false]) {
      for (const bottomStack of hasBottomPair ? [false, true] : [false]) {
        const candidate = placePortraitWings(rawWings, centerBounds, topStack, bottomStack)
        const b = placedBounds(candidate, centerBounds)
        const width = b.maxX - b.minX + 96
        const height = b.maxY - b.minY + 96
        // ≈ height/width of the canvas on a typical phone; minimising this gives the largest fit.
        const score = Math.max(width, height / 1.9)
        if (!best || score < best.score - 1e-6) best = { wings: candidate, score }
      }
    }
    if (best) {
      for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
        const w = best.wings[key]
        if (w) rawWings[key] = w
      }
    }
    const list = [rawWings.paternal, rawWings.maternal, rawWings.partner, rawWings.descendants].filter(
      (w): w is WingRaw => Boolean(w),
    )
    resolveWingCollisions(list, orientation)
  }

  // ----- Collect placed people from all wings. -----
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    const wing = rawWings[key]
    if (!wing) continue
    for (const p of wing.people) put(p.id, p.x, p.y, key, p.blockId, p.layer)
  }

  // Guarantee everyone ended up somewhere (should always hold; defensive for odd datasets).
  for (const p of model.people) {
    if (!placed.has(p.id)) put(p.id, 0, 0, 'partner', 'fallback', 0)
  }

  // ----- Region and global bounds. -----
  const regionPeople = new Map<RegionKey, Array<{ x: number; y: number }>>()
  for (const p of placed.values()) {
    const list = regionPeople.get(p.region) ?? []
    list.push(p)
    regionPeople.set(p.region, list)
  }
  const regions: Record<RegionKey, RegionBounds | null> = {
    center: regionFromPeople(regionPeople.get('center') ?? []),
    paternal: regionFromPeople(regionPeople.get('paternal') ?? []),
    maternal: regionFromPeople(regionPeople.get('maternal') ?? []),
    descendants: regionFromPeople(regionPeople.get('descendants') ?? []),
    partner: regionFromPeople(regionPeople.get('partner') ?? []),
  }
  for (const key of Object.keys(regions) as RegionKey[]) {
    const r = regions[key]
    if (r) r.key = key
  }

  const allBounds = boundsOfPeople([...placed.values()])
  const PAD = 48
  const bounds = {
    x: allBounds.minX - PAD,
    y: allBounds.minY - PAD,
    width: allBounds.maxX - allBounds.minX + PAD * 2,
    height: allBounds.maxY - allBounds.minY + PAD * 2,
  }

  return {
    focusId,
    orientation,
    cardWidth: CARD_WIDTH,
    cardHeight: CARD_HEIGHT,
    persons: placed,
    order,
    regions,
    bounds,
    focusPoint: { x: 0, y: 0 },
  }
}

/** Utility used by tests: true if any two card rectangles overlap. */
export function findOverlappingCards(layout: LayoutResult): Array<[string, string]> {
  const list = [...layout.persons.values()]
  const out: Array<[string, string]> = []
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      if (
        a.x - a.width / 2 < b.x + b.width / 2 &&
        a.x + a.width / 2 > b.x - b.width / 2 &&
        a.y - a.height / 2 < b.y + b.height / 2 &&
        a.y + a.height / 2 > b.y - b.height / 2
      ) {
        out.push([a.id, b.id])
      }
    }
  }
  return out
}
