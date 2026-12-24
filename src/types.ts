export interface PersonData {
  [key: string]: string | undefined
  'first name'?: string
  'last name'?: string
  gender?: string
  born?: string
  died?: string
  job?: string
  notes?: string
}

export interface PersonRels {
  parents?: string[]
  spouses?: string[]
  children?: string[]
}

export interface Person {
  id: string
  data: PersonData
  rels?: PersonRels
}

export type WingKey = 'paternal' | 'maternal' | 'descendants' | 'partner'
export type RegionKey = WingKey | 'center'
export type Orientation = 'landscape' | 'portrait'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

/** A person after layout. x/y are the centre of the card in world coordinates. */
export interface PlacedPerson {
  id: string
  x: number
  y: number
  width: number
  height: number
  region: RegionKey
  blockId: string
  layer: number
}

export interface RegionBounds {
  key: RegionKey
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface LayoutResult {
  focusId: string
  orientation: Orientation
  cardWidth: number
  cardHeight: number
  persons: Map<string, PlacedPerson>
  order: string[]
  regions: Record<RegionKey, RegionBounds | null>
  bounds: Rect
  focusPoint: Point
}

export type RelationKind = 'parent' | 'child' | 'partner' | 'sibling'

export interface RelativeRef {
  id: string
  kind: RelationKind
}
