#!/usr/bin/env node
/**
 * Validates public/data.json before build/deploy.
 * Exits non-zero on structural problems that would break the tree layout.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const dataPath = resolve(here, '..', 'public', 'data.json')

function fail(message) {
  console.error(`✖ ${message}`)
  process.exitCode = 1
}

function warn(message) {
  console.warn(`⚠ ${message}`)
}

let raw
try {
  raw = JSON.parse(readFileSync(dataPath, 'utf8'))
} catch (err) {
  console.error(`✖ Could not parse ${dataPath}: ${err.message}`)
  process.exit(1)
}

if (!Array.isArray(raw)) {
  console.error('✖ public/data.json must be a JSON array of people.')
  process.exit(1)
}
if (raw.length === 0) {
  console.error('✖ public/data.json is empty.')
  process.exit(1)
}

const byId = new Map()
const errors = []
const warnings = []

raw.forEach((person, i) => {
  if (!person || typeof person !== 'object' || Array.isArray(person)) {
    errors.push(`Person #${i} is not an object.`)
    return
  }
  if (typeof person.id !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/i.test(person.id)) {
    errors.push(`Person #${i} has an invalid id: ${JSON.stringify(person.id)} (use letters, numbers, _ or -).`)
    return
  }
  if (byId.has(person.id)) {
    errors.push(`Duplicate person id: ${person.id}`)
    return
  }
  if (!person.data || typeof person.data !== 'object' || Array.isArray(person.data)) {
    errors.push(`Person ${person.id} is missing a "data" object.`)
    return
  }
  if (person.rels !== undefined && (typeof person.rels !== 'object' || Array.isArray(person.rels))) {
    errors.push(`Person ${person.id} has an invalid "rels" object.`)
  }
  byId.set(person.id, person)
})

if (errors.length) {
  errors.forEach(fail)
  process.exit(1)
}

const relKeys = ['parents', 'spouses', 'children']
for (const p of byId.values()) {
  const rels = p.rels ?? {}
  for (const key of relKeys) {
    const list = rels[key]
    if (list === undefined) continue
    if (!Array.isArray(list)) {
      errors.push(`${p.id}: rels.${key} must be an array.`)
      continue
    }
    for (const other of list) {
      if (typeof other !== 'string' || !byId.has(other)) {
        errors.push(`${p.id}: rels.${key} references unknown person ${JSON.stringify(other)}.`)
      }
      if (other === p.id) errors.push(`${p.id}: rels.${key} references themself.`)
    }
  }
  for (const key of Object.keys(rels)) {
    if (!relKeys.includes(key)) warnings.push(`${p.id}: unknown rels key "${key}" (ignored by the app).`)
  }
}

if (errors.length) {
  errors.forEach(fail)
  process.exit(1)
}

// Symmetry / consistency warnings (the app repairs these automatically, but better to keep data clean).
let asymmetries = 0
for (const p of byId.values()) {
  const rels = p.rels ?? {}
  for (const par of rels.parents ?? []) {
    const childList = byId.get(par).rels?.children ?? []
    if (!childList.includes(p.id)) {
      asymmetries++
      warnings.push(`${par} is listed as a parent of ${p.id}, but ${par}.rels.children does not include ${p.id}.`)
    }
  }
  for (const child of rels.children ?? []) {
    const parentList = byId.get(child).rels?.parents ?? []
    if (!parentList.includes(p.id)) {
      asymmetries++
      warnings.push(`${p.id} lists ${child} as a child, but ${child}.rels.parents does not include ${p.id}.`)
    }
  }
  for (const sp of rels.spouses ?? []) {
    const spList = byId.get(sp).rels?.spouses ?? []
    if (!spList.includes(p.id)) {
      asymmetries++
      warnings.push(`${p.id} lists spouse ${sp}, but ${sp}.rels.spouses does not include ${p.id}.`)
    }
  }
}

// Parent-child cycle detection.
const state = new Map()
let cycleFound = false
function visit(id, stack) {
  const s = state.get(id) ?? 0
  if (s === 1) {
    cycleFound = true
    errors.push(`Parent-child cycle detected: ${[...stack, id].join(' → ')}`)
    return
  }
  if (s === 2) return
  state.set(id, 1)
  for (const child of byId.get(id).rels?.children ?? []) visit(child, [...stack, id])
  state.set(id, 2)
}
for (const id of byId.keys()) visit(id, [])

// Duplicate relations and multiple-parent hints.
for (const p of byId.values()) {
  for (const key of relKeys) {
    const list = p.rels?.[key] ?? []
    if (new Set(list).size !== list.length) warnings.push(`${p.id}: duplicate entries in rels.${key}.`)
  }
  const parents = p.rels?.parents ?? []
  if (parents.length > 2) warnings.push(`${p.id}: more than two parents (${parents.length}); layout will group them together.`)
}

// Coverage statistics for the data-quality report.
const unknownName = [...byId.values()].filter((p) => {
  const first = (p.data['first name'] ?? '').trim()
  return !first || /^-+\?-*$/.test(first)
}).length
const missingBirth = [...byId.values()].filter((p) => !p.data.born).length
const missingDeath = [...byId.values()].filter((p) => !p.data.died).length
const notes = [...byId.values()].filter((p) => p.data.notes).length
const unknownGender = [...byId.values()].filter((p) => !['M', 'F'].includes((p.data.gender ?? '').trim().toUpperCase())).length

console.log(`Family data: ${byId.size} people`)
console.log(`  • ${byId.size - missingBirth} with birth info, ${byId.size - missingDeath} with death info`)
console.log(`  • ${byId.size - unknownName} with a known first name, ${byId.size - unknownGender} with known gender`)
console.log(`  • ${notes} with notes; ${asymmetries} relationship asymmetries`)
if (warnings.length) {
  for (const w of warnings.slice(0, 40)) warn(w)
  if (warnings.length > 40) warn(`…and ${warnings.length - 40} more warnings.`)
}
if (cycleFound) {
  for (const e of errors) fail(e)
  process.exit(1)
}
if (errors.length) {
  for (const e of errors) fail(e)
  process.exit(1)
}
console.log('✔ Family data is structurally valid.')
