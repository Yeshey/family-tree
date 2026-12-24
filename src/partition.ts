import {
  bloodKindred,
  descendantsInclusive,
  fatherOf,
  motherOf,
  type FamilyModel,
} from './data'
import type { WingKey } from './types'

export interface PartitionResult {
  focusId: string
  center: Set<string>
  wings: Record<WingKey, Set<string>>
  /** People used to align a wing visually (father/mother). */
  primary: Partial<Record<WingKey, string>>
  /** True when the partner wing actually contains a partner's blood relatives. */
  partnerKindred: boolean
}

/**
 * Divide everyone in the dataset into four disjoint regions around the focus person:
 *   - center: the focus person and their partner(s)
 *   - paternal: blood relatives of the father (includes siblings/cousins on that side)
 *   - maternal: blood relatives of the mother (remaining shared relatives go paternal)
 *   - descendants: blood descendants of the focus person and their partners
 *   - partner: blood relatives of the focus person's partner(s), plus any in-law fallback
 * Every person is assigned to exactly one region, so nobody ever disappears.
 */
export function partitionFamily(model: FamilyModel, focusId: string): PartitionResult {
  if (!model.byId.has(focusId)) throw new Error(`Unknown focus person: ${focusId}`)

  const center = new Set<string>([focusId, ...(model.partners.get(focusId) ?? [])])
  const assigned = new Set<string>(center)

  const wings: Record<WingKey, Set<string>> = {
    paternal: new Set(),
    maternal: new Set(),
    descendants: new Set(),
    partner: new Set(),
  }

  const addBlood = (target: Set<string>, source: Iterable<string>) => {
    for (const id of source) {
      if (assigned.has(id)) continue
      target.add(id)
      assigned.add(id)
    }
  }

  // Descendants of the focus person, plus their partners.
  const descBlood = descendantsInclusive(model, focusId)
  descBlood.delete(focusId)
  addBlood(wings.descendants, descBlood)
  for (const member of [...wings.descendants]) {
    for (const partner of model.partners.get(member) ?? []) {
      if (!assigned.has(partner)) {
        wings.descendants.add(partner)
        assigned.add(partner)
      }
    }
  }

  const father = fatherOf(model, focusId)
  const mother = motherOf(model, focusId)
  const primary: Partial<Record<WingKey, string>> = {}

  if (father) {
    primary.paternal = father
    addBlood(wings.paternal, bloodKindred(model, father))
  }
  if (mother) {
    primary.maternal = mother
    addBlood(wings.maternal, bloodKindred(model, mother))
  }

  // Partners of the focus person: their blood relatives form the partner wing.
  let partnerKindred = false
  const focusPartners = model.partners.get(focusId) ?? []
  for (const partner of focusPartners) {
    for (const id of bloodKindred(model, partner)) {
      if (assigned.has(id)) continue
      wings.partner.add(id)
      assigned.add(id)
      partnerKindred = true
    }
  }

  // Add spouses/partners of people already placed (e.g. spouses who married into the family).
  for (const key of ['paternal', 'maternal', 'descendants', 'partner'] as const) {
    for (const member of [...wings[key]]) {
      for (const partner of model.partners.get(member) ?? []) {
        if (assigned.has(partner)) continue
        wings[key].add(partner)
        assigned.add(partner)
      }
    }
  }

  // Anything still unassigned (in-laws of in-laws, data quirks) goes to the partner/extended wing.
  for (const p of model.people) {
    if (!assigned.has(p.id)) {
      wings.partner.add(p.id)
      assigned.add(p.id)
    }
  }

  return { focusId, center, wings, primary, partnerKindred }
}
