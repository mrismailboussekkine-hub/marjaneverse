import type { Rect } from '../core/nav.ts'
import type { TerroirId } from '../core/cart.ts'
import type { DeptId } from '../data/products.ts'

/** Floor plan in metres. North is -z; the entrance is on the south wall. */
export const STORE: Rect = { x0: -26, z0: -20, x1: 26, z1: 20 }
export const HEIGHT = 6

export const GONDOLA = { z0: -8, z1: 6, half: 0.52, height: 2.02 }
export const GONDOLAS: readonly { x: number; west: DeptId; east: DeptId }[] = [
  { x: -8, west: 'huiles', east: 'couscous' },
  { x: -3, west: 'conserves', east: 'the' },
  { x: 2, west: 'petitdej', east: 'biscuits' },
  { x: 7, west: 'snacks', east: 'boissons' },
  { x: 12, west: 'eaux', east: 'entretien' },
  { x: 17, west: 'beaute', east: 'maison' },
]
export const SHELF_Y = [0.16, 0.64, 1.1, 1.54]

export const PRODUCE_ISLANDS = [{ x: -18.6, z: -2.6 }, { x: -18.6, z: 4.2 }]
export const HOME_TABLES = [{ x: 22, z: -5 }, { x: 22, z: 6.4 }]
export const PROMOS = [{ x: -5.4, z: 12.2 }, { x: 5, z: 12.2 }]
export const LANES = [9.5, 13.5, 17.5, 21.5]
export const LANE_Z = { z0: 11.6, z1: 15.4 }
export const START = { x: 0, z: 16.6 }
export const CAT = { x: 3.6, z: 18.3 }
export const CARTS = { x0: -9.6, z0: 17.2, x1: -5.4, z1: 19.4 }
export const TEA = { x: -19.5, z: 16.4 }

export interface PortalSpot { id: TerroirId; x: number; z: number; /** direction the arch faces */ yaw: number }
export const PORTALS: readonly PortalSpot[] = [
  { id: 'meknes', x: 4, z: -19.9, yaw: 0 },
  { id: 'tafilalet', x: -25.9, z: -10.6, yaw: Math.PI / 2 },
  { id: 'souss', x: 25.9, z: 1, yaw: -Math.PI / 2 },
  { id: 'atlas', x: 25.9, z: -14.4, yaw: -Math.PI / 2 },
]
/** Spot in front of an arch. */
export const portalStand = (p: PortalSpot, d = 2.4) => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d })

const r = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2 })

export const OBSTACLES: readonly Rect[] = [
  ...GONDOLAS.map((g) => ({ x0: g.x - 0.56, z0: GONDOLA.z0 - 0.5, x1: g.x + 0.56, z1: GONDOLA.z1 + 0.5 })),
  { x0: -26, z0: -6.6, x1: -24.3, z1: 9.2 }, // produce wall
  ...PRODUCE_ISLANDS.map((p) => r(p.x, p.z, 4.2, 2.3)),
  { x0: -25, z0: -20, x1: -12, z1: -16.6 }, // bakery
  { x0: -10.4, z0: -18.6, x1: 1.6, z1: -16.2 }, // spices and olives
  { x0: 7, z0: -20, x1: 22.4, z1: -18.3 }, // dairy
  ...HOME_TABLES.map((p) => r(p.x, p.z, 2.6, 1.6)),
  ...PROMOS.map((p) => r(p.x, p.z, 1.7, 1.7)),
  ...LANES.map((x) => ({ x0: x - 0.95, z0: LANE_Z.z0, x1: x + 0.55, z1: LANE_Z.z1 })),
  { x0: CARTS.x0, z0: CARTS.z0, x1: CARTS.x1, z1: CARTS.z1 },
  r(TEA.x, TEA.z, 1.3, 1.3), r(-23, 14.4, 1.1, 1.1), r(-16.2, 18.2, 1.1, 1.1),
  { x0: -26, z0: 17.6, x1: -20.6, z1: 20 }, // tea counter
  r(CAT.x, CAT.z, 0.9, 0.7),
  { x0: -12.2, z0: 12.4, x1: -11.9, z1: 20 }, // low planter between café and entrance
]
