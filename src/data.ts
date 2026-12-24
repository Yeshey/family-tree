import type { Person, PersonData } from './types'

export const ROOT_ID = 'joao_filipe'

export interface FamilyModel {
  people: Person[]
  byId: Map<string, Person>
  index: Map<string, number>
  parents: Map<string, string[]>
  children: Map<string, string[]>
  spouses: Map<string, string[]>
  /** spouses plus anyone who shares a child (co-parents). Symmetric. */
  partners: Map<string, string[]>
  /** Generation number relative to ROOT_ID (parents -1, children +1, partners 0). */
  generation: Map<string, number>
}

function uniqueSortedByIndex(ids: string[], index: Map<string, number>): string[] {
  return [...new Set(ids)].filter((id) => index.has(id)).sort((a, b) => (index.get(a) ?? 0) - (index.get(b) ?? 0))
}

export function buildModel(raw: unknown): FamilyModel {
  if (!Array.isArray(raw)) throw new Error('Family data must be a JSON array of people.')
  const people: Person[] = []
  const byId = new Map<string, Person>()
  const index = new Map<string, number>()

  raw.forEach((item, i) => {
    if (!item || typeof item !== 'object') throw new Error(`Person at index ${i} is not an object.`)
    const p = item as Person
    if (typeof p.id !== 'string' || !p.id) throw new Error(`Person at index ${i} has no id.`)
    if (byId.has(p.id)) throw new Error(`Duplicate person id: ${p.id}`)
    people.push({ id: p.id, data: { ...(p.data ?? {}) }, rels: p.rels ? { ...p.rels } : {} })
    byId.set(p.id, p)
    index.set(p.id, i)
  })

  const parents = new Map<string, string[]>()
  const children = new Map<string, string[]>()
  const spouses = new Map<string, string[]>()
  for (const p of people) {
    parents.set(p.id, [])
    children.set(p.id, [])
    spouses.set(p.id, [])
  }

  // Collect parent/child links from both sides so slightly asymmetric data still works.
  for (const p of people) {
    const rels = p.rels ?? {}
    for (const par of rels.parents ?? []) {
      if (!byId.has(par)) continue
      parents.get(p.id)!.push(par)
      children.get(par)!.push(p.id)
    }
    for (const child of rels.children ?? []) {
      if (!byId.has(child)) continue
      children.get(p.id)!.push(child)
      parents.get(child)!.push(p.id)
    }
    for (const sp of rels.spouses ?? []) {
      if (!byId.has(sp)) continue
      spouses.get(p.id)!.push(sp)
      spouses.get(sp)!.push(p.id)
    }
  }

  for (const p of people) {
    parents.set(p.id, uniqueSortedByIndex(parents.get(p.id)!, index))
    children.set(p.id, uniqueSortedByIndex(children.get(p.id)!, index))
    spouses.set(p.id, uniqueSortedByIndex(spouses.get(p.id)!, index))
  }

  // Remove people from being their own parent (defensive against dirty data).
  for (const p of people) {
    parents.set(p.id, parents.get(p.id)!.filter((id) => id !== p.id))
    children.set(p.id, children.get(p.id)!.filter((id) => id !== p.id))
  }

  const partners = new Map<string, string[]>()
  const partnerSets = new Map<string, Set<string>>()
  for (const p of people) partnerSets.set(p.id, new Set(spouses.get(p.id)))
  for (const p of people) {
    for (const child of children.get(p.id) ?? []) {
      const ps = parents.get(child) ?? []
      for (const a of ps) {
        for (const b of ps) {
          if (a !== b && partnerSets.has(a) && partnerSets.has(b)) partnerSets.get(a)!.add(b)
        }
      }
    }
  }
  for (const p of people) {
    partners.set(p.id, uniqueSortedByIndex([...partnerSets.get(p.id)!], index))
  }

  // Generation numbers. Parents are one generation above children, partners share a generation.
  const generation = new Map<string, number>()
  const adjacency = new Map<string, Array<{ id: string; delta: number }>>()
  for (const p of people) adjacency.set(p.id, [])
  for (const p of people) {
    for (const par of parents.get(p.id)!) {
      adjacency.get(p.id)!.push({ id: par, delta: -1 })
      adjacency.get(par)!.push({ id: p.id, delta: 1 })
    }
    for (const partner of partners.get(p.id)!) {
      adjacency.get(p.id)!.push({ id: partner, delta: 0 })
      adjacency.get(partner)!.push({ id: p.id, delta: 0 })
    }
  }

  const seedOrder = [ROOT_ID, ...people.map((p) => p.id)].filter((id) => byId.has(id))
  for (const seed of seedOrder) {
    if (generation.has(seed)) continue
    generation.set(seed, 0)
    const queue = [seed]
    while (queue.length) {
      const cur = queue.shift()!
      const curGen = generation.get(cur)!
      for (const edge of adjacency.get(cur) ?? []) {
        if (!generation.has(edge.id)) {
          generation.set(edge.id, curGen + edge.delta)
          queue.push(edge.id)
        }
      }
    }
  }

  return {
    people,
    byId,
    index,
    parents,
    children,
    spouses,
    partners,
    generation,
  }
}

export function displayName(model: FamilyModel, id: string): string {
  const p = model.byId.get(id)
  if (!p) return id
  const first = (p.data['first name'] ?? '').trim()
  const last = (p.data['last name'] ?? '').trim()
  const clean = (s: string) => s.replace(/^-+\?-*$/g, '').trim()
  const f = clean(first) || (first ? 'Unknown' : 'Unknown')
  const l = clean(last)
  const full = `${f} ${l}`.trim()
  return full || 'Unknown'
}

export function isUnknownName(model: FamilyModel, id: string): boolean {
  const p = model.byId.get(id)
  if (!p) return true
  const first = (p.data['first name'] ?? '').trim()
  return !first || /^-+\?-*$/.test(first) || first === 'Unknown'
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function personGender(model: FamilyModel, id: string): 'M' | 'F' | 'U' {
  const g = (model.byId.get(id)?.data.gender ?? '').trim().toUpperCase()
  if (g === 'M' || g === 'MALE' || g === 'HOMEM') return 'M'
  if (g === 'F' || g === 'FEMALE' || g === 'MULHER') return 'F'
  return 'U'
}

export function extractYear(value: string | undefined): number | null {
  if (!value) return null
  const m = value.match(/\b(1[0-9]{3}|20[0-9]{2})\b/)
  return m ? Number(m[1]) : null
}

export function lifeSpan(model: FamilyModel, id: string): string {
  const p = model.byId.get(id)
  if (!p) return ''
  const born = extractYear(p.data.born)
  const died = extractYear(p.data.died)
  if (born && died) return `${born}–${died}`
  if (born) return `b. ${born}`
  if (died) return `d. ${died}`
  return ''
}

export function ageText(model: FamilyModel, id: string): string {
  const p = model.byId.get(id)
  if (!p) return ''
  const born = extractYear(p.data.born)
  const died = extractYear(p.data.died)
  if (born && died) return `${Math.max(0, died - born)} years`
  if (born && !died) {
    const now = new Date().getFullYear()
    const age = Math.max(0, now - born)
    // Avoid absurd "160 if still living" labels for historical people whose death date is unknown.
    return age <= 100 ? `${age} if still living` : ''
  }
  return ''
}

/** All blood ancestors, including the person themself. */
export function ancestorsInclusive(model: FamilyModel, id: string): Set<string> {
  const out = new Set<string>()
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop()!
    if (out.has(cur)) continue
    out.add(cur)
    for (const par of model.parents.get(cur) ?? []) stack.push(par)
  }
  return out
}

/** All blood descendants, including the person themself. */
export function descendantsInclusive(model: FamilyModel, id: string): Set<string> {
  const out = new Set<string>()
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop()!
    if (out.has(cur)) continue
    out.add(cur)
    for (const child of model.children.get(cur) ?? []) stack.push(child)
  }
  return out
}

/**
 * Blood relatives of a person: all ancestors, all descendants of those ancestors
 * (siblings, cousins, uncles, nieces, …), and the person themself.
 * Spouses/co-parents are deliberately NOT included — they are placed as satellites.
 */
export function bloodKindred(model: FamilyModel, id: string): Set<string> {
  const out = new Set<string>()
  for (const anc of ancestorsInclusive(model, id)) {
    for (const desc of descendantsInclusive(model, anc)) out.add(desc)
  }
  return out
}

export function siblingsOf(model: FamilyModel, id: string): string[] {
  const out = new Set<string>()
  for (const par of model.parents.get(id) ?? []) {
    for (const child of model.children.get(par) ?? []) {
      if (child !== id) out.add(child)
    }
  }
  return [...out].sort((a, b) => (model.index.get(a) ?? 0) - (model.index.get(b) ?? 0))
}

export function fatherOf(model: FamilyModel, id: string): string | undefined {
  const ps = model.parents.get(id) ?? []
  return ps.find((p) => personGender(model, p) === 'M') ?? ps[0]
}

export function motherOf(model: FamilyModel, id: string): string | undefined {
  const ps = model.parents.get(id) ?? []
  return ps.find((p) => p !== fatherOf(model, id) && personGender(model, p) === 'F') ?? ps.find((p) => p !== fatherOf(model, id))
}

export function knownDataKeys(): string[] {
  return ['first name', 'last name', 'gender', 'born', 'died', 'job', 'notes']
}

export function extraDataEntries(data: PersonData): Array<[string, string]> {
  const known = new Set(knownDataKeys())
  return Object.entries(data).filter((entry): entry is [string, string] => {
    const [key, value] = entry
    return !known.has(key) && typeof value === 'string' && value.trim().length > 0
  })
}

/** A short human description of how `personId` is related to `focusId`. */
export function relationTo(model: FamilyModel, focusId: string, personId: string): string {
  if (focusId === personId) return 'Focused person'
  const gender = personGender(model, personId)
  const p = (m: string, f: string, n: string) => (gender === 'M' ? m : gender === 'F' ? f : n)

  const pParents = model.parents.get(focusId) ?? []
  if (pParents.includes(personId)) return p('Father', 'Mother', 'Parent')

  const pChildren = model.children.get(focusId) ?? []
  if (pChildren.includes(personId)) return p('Son', 'Daughter', 'Child')

  const pPartners = model.partners.get(focusId) ?? []
  if (pPartners.includes(personId)) return 'Partner'

  const pSiblings = siblingsOf(model, focusId)
  if (pSiblings.includes(personId)) return p('Brother', 'Sister', 'Sibling')

  // Ascend from both people to find the closest common ancestor.
  const fAnc = ancestorDistances(model, focusId)
  const qAnc = ancestorDistances(model, personId)
  let bestDist = Infinity
  let bestDepthF = -1
  let bestDepthQ = -1
  for (const [anc, df] of fAnc) {
    const dq = qAnc.get(anc)
    if (dq === undefined) continue
    if (df + dq < bestDist || (df + dq === bestDist && df > bestDepthF)) {
      bestDist = df + dq
      bestDepthF = df
      bestDepthQ = dq
    }
  }
  if (bestDist === Infinity) return 'Relative'
  if (bestDepthF === 0 && bestDepthQ > 0) return ancestorLabel(bestDepthQ, gender, false)
  if (bestDepthQ === 0 && bestDepthF > 0) return ancestorLabel(bestDepthF, gender, true)

  // Collateral relation: parent's sibling, cousin, etc.
  if (bestDepthF === 1) {
    if (bestDepthQ === 1) return p('Brother', 'Sister', 'Sibling')
    const extra = bestDepthQ - 2
    const prefix = extra === 0 ? '' : extra === 1 ? 'First ' : extra === 2 ? 'Second ' : extra === 3 ? 'Third ' : `${extra + 1}th `
    if (extra === 0) return p('Nephew', 'Niece', 'Nibling')
    return `${prefix}${p('Cousin', 'Cousin', 'Cousin')}`
  }
  if (bestDepthF >= 2 && bestDepthQ === 1) {
    const n = bestDepthF - 1
    const greats = n <= 1 ? '' : 'Great-'.repeat(n - 1)
    return `${greats}${p('Uncle', 'Aunt', 'Uncle/Aunt')}`
  }
  if (bestDepthF > 0 && bestDepthQ > 0) {
    const removed = Math.abs(bestDepthF - bestDepthQ)
    const base = 'Cousin'
    if (removed === 0) {
      return bestDepthF === 2 ? base : `${ordinal(bestDepthF - 1)} ${base}`
    }
    return `${base} (${removed} generation${removed > 1 ? 's' : ''} removed)`
  }
  return 'Relative'
}

function ancestorLabel(depth: number, gender: 'M' | 'F' | 'U', isAncestor: boolean): string {
  const g = (m: string, f: string, n: string) => (gender === 'M' ? m : gender === 'F' ? f : n)
  if (isAncestor) {
    if (depth === 1) return g('Father', 'Mother', 'Parent')
    const greats = depth === 2 ? '' : 'Great-'.repeat(depth - 2)
    return `${greats}${g('Grandfather', 'Grandmother', 'Grandparent')}`
  }
  if (depth === 1) return g('Son', 'Daughter', 'Child')
  const greats = depth === 2 ? '' : 'Great-'.repeat(depth - 2)
  return `${greats}${g('Grandson', 'Granddaughter', 'Grandchild')}`
}

function ordinal(n: number): string {
  if (n === 1) return 'First'
  if (n === 2) return 'Second'
  if (n === 3) return 'Third'
  return `${n}th`
}

function ancestorDistances(model: FamilyModel, id: string): Map<string, number> {
  const dist = new Map<string, number>()
  const queue: Array<[string, number]> = [[id, 0]]
  while (queue.length) {
    const [cur, d] = queue.shift()!
    if (dist.has(cur)) continue
    dist.set(cur, d)
    for (const par of model.parents.get(cur) ?? []) queue.push([par, d + 1])
  }
  return dist
}
