/**
 * Exhaustive layout sanity check: lays out the whole tree centred on every single
 * person in both landscape and portrait orientations. Fails on missing people,
 * duplicate placements, wrong regions, overlapping cards, or broken direction rules.
 *
 * Run with: npm run test:layout
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildModel, fatherOf, motherOf, ROOT_ID } from '../src/data'
import { findOverlappingCards, layoutFamily } from '../src/layout'
import { partitionFamily } from '../src/partition'
import type { Orientation } from '../src/types'

const dataPath = resolve(process.cwd(), 'public', 'data.json')
const raw = JSON.parse(readFileSync(dataPath, 'utf8'))
const model = buildModel(raw)

const failures: string[] = []
const orientations: Orientation[] = ['landscape', 'portrait']
let layoutsChecked = 0
let worstOverlaps = 0
let maxAbsCoord = 0

function check(condition: unknown, message: string) {
  if (!condition) failures.push(message)
}

for (const focus of model.people.map((p) => p.id)) {
  const partition = partitionFamily(model, focus)
  // Partition must cover every person exactly once.
  const seen = new Set<string>()
  for (const id of partition.center) {
    check(!seen.has(id), `[${focus}] duplicate assignment ${id}`)
    seen.add(id)
  }
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    for (const id of partition.wings[key]) {
      check(!seen.has(id), `[${focus}] duplicate assignment ${id} (${key})`)
      seen.add(id)
    }
  }
  check(seen.size === model.people.length, `[${focus}] partition covers ${seen.size}/${model.people.length}`)

  for (const orientation of orientations) {
    layoutsChecked++
    const layout = layoutFamily(model, focus, orientation)
    const label = `[${focus}/${orientation}]`

    check(layout.persons.size === model.people.length, `${label} placed ${layout.persons.size}/${model.people.length}`)
    check(layout.order.length === model.people.length, `${label} order length ${layout.order.length}/${model.people.length}`)
    check(new Set(layout.order).size === layout.order.length, `${label} duplicate people in order`)

    const focusPlaced = layout.persons.get(focus)
    check(focusPlaced?.x === 0 && focusPlaced?.y === 0, `${label} focus is not at origin`)
    check(focusPlaced?.region === 'center', `${label} focus region is not center`)

    for (const [id, p] of layout.persons) {
      check(Number.isFinite(p.x) && Number.isFinite(p.y), `${label} non-finite coordinates for ${id}`)
      maxAbsCoord = Math.max(maxAbsCoord, Math.abs(p.x), Math.abs(p.y))
      const expectedRegion =
        partition.center.has(id)
          ? 'center'
          : partition.wings.paternal.has(id)
            ? 'paternal'
            : partition.wings.maternal.has(id)
              ? 'maternal'
              : partition.wings.descendants.has(id)
                ? 'descendants'
                : 'partner'
      check(p.region === expectedRegion, `${label} ${id} has region ${p.region}, expected ${expectedRegion}`)
      if (id !== focus && expectedRegion === 'center') {
        check(partition.center.has(id), `${label} non-center person in center: ${id}`)
      }
    }

    // Direction rules (where the family member exists and belongs to that wing).
    const father = fatherOf(model, focus)
    const mother = motherOf(model, focus)
    const dir = orientation
    if (father && partition.wings.paternal.has(father)) {
      const fp = layout.persons.get(father)!
      if (dir === 'landscape') check(fp.x < 0, `${label} father not to the left (x=${fp.x.toFixed(1)})`)
      else check(fp.y < 0, `${label} father not above (y=${fp.y.toFixed(1)})`)
    }
    if (mother && partition.wings.maternal.has(mother)) {
      const mp = layout.persons.get(mother)!
      if (dir === 'landscape') check(mp.x > 0, `${label} mother not to the right (x=${mp.x.toFixed(1)})`)
      else check(mp.y > 0, `${label} mother not below (y=${mp.y.toFixed(1)})`)
    }
    for (const child of model.children.get(focus) ?? []) {
      if (!partition.wings.descendants.has(child)) continue
      const cp = layout.persons.get(child)!
      check(cp.y > 0, `${label} child ${child} not below focus (y=${cp.y.toFixed(1)})`)
    }

    const overlaps = findOverlappingCards(layout)
    worstOverlaps = Math.max(worstOverlaps, overlaps.length)
    for (const [a, b] of overlaps.slice(0, 3)) {
      failures.push(`${label} overlap: ${a} ↔ ${b}`)
    }
    check(layout.bounds.width > 0 && layout.bounds.height > 0, `${label} empty bounds`)
  }
}

// Root person should exist in dataset if data is evolvable; don't hard-fail if renamed, just report.
if (!model.byId.has(ROOT_ID)) {
  console.warn(`⚠ ROOT_ID "${ROOT_ID}" not found in data; app will fall back to the first person.`)
}

if (failures.length) {
  console.error(`✖ Layout check failed with ${failures.length} issue(s):`)
  for (const f of failures.slice(0, 40)) console.error(`  - ${f}`)
  if (failures.length > 40) console.error(`  …and ${failures.length - 40} more.`)
  process.exit(1)
}

console.log(`✔ Layout check passed: ${layoutsChecked} layouts (${model.people.length} people × 2 orientations).`)
console.log(`  • zero missing/duplicate people, zero overlaps`)
console.log(`  • maximum worst-case overlap count in any layout: ${worstOverlaps}`)
console.log(`  • largest coordinate magnitude: ${Math.round(maxAbsCoord)}px`)
