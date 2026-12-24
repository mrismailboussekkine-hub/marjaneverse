import type { DeptId, Text3 } from './products.ts'

export interface Department {
  id: DeptId
  name: Text3
  color: string
  /** Where a guided walk ends: standing point and what to face. */
  stand: { x: number; z: number; lookX: number; lookZ: number }
}

const d = (id: DeptId, fr: string, en: string, ar: string, color: string, x: number, z: number, lookX: number, lookZ: number): Department => ({
  id, name: [fr, en, ar], color, stand: { x, z, lookX, lookZ },
})

/** Positions follow the floor plan in world/plan.ts. */
export const DEPARTMENTS: readonly Department[] = [
  d('fruits', 'Fruits & légumes', 'Fruit & vegetables', 'خضر وفواكه', '#2f9e44', -14.2, 4, -18, 3),
  d('boulangerie', 'Boulangerie', 'Bakery', 'المخبزة', '#c8781e', -18.5, -14.4, -18.5, -18),
  d('epices', 'Épices & olives', 'Spices & olives', 'توابل وزيتون', '#d1481f', -4.5, -13.2, -4.5, -17),
  d('cremerie', 'Crèmerie', 'Dairy', 'الألبان', '#1d7fd0', 13, -15.6, 13, -19),
  d('huiles', 'Huiles', 'Oils', 'الزيوت', '#7f9427', -10.4, -1, -8, -1),
  d('couscous', 'Couscous & farines', 'Couscous & flour', 'كسكس ودقيق', '#e0a21c', -5.6, -1, -8, -1),
  d('conserves', 'Conserves', 'Canned goods', 'المعلبات', '#c22a1e', -5.4, 1, -3, 1),
  d('the', 'Thé, café & sucre', 'Tea, coffee & sugar', 'شاي وقهوة وسكر', '#0f7a4b', -0.6, -1, -3, -1),
  d('petitdej', 'Petit-déjeuner', 'Breakfast', 'الفطور', '#c8840e', -0.4, 1, 2, 1),
  d('biscuits', 'Biscuits', 'Biscuits', 'البسكويت', '#b0601e', 4.4, -1, 2, -1),
  d('snacks', 'Apéritif & snacks', 'Snacks', 'المقرمشات', '#d62839', 4.6, 1, 7, 1),
  d('boissons', 'Boissons', 'Drinks', 'المشروبات', '#f26a1b', 9.4, -1, 7, -1),
  d('eaux', 'Eaux', 'Water', 'المياه', '#1d9ad0', 9.6, 1, 12, 1),
  d('entretien', 'Entretien', 'Cleaning', 'التنظيف', '#0a57a8', 14.4, -1, 12, -1),
  d('beaute', 'Hammam & beauté', 'Hammam & beauty', 'الحمام والجمال', '#b0305a', 14.6, 1, 17, 1),
  d('maison', 'Maison', 'Home', 'المنزل', '#5b6b7c', 19.4, -1, 17, -1),
]

const byId = new Map(DEPARTMENTS.map((x) => [x.id, x]))
export const deptById = (id: DeptId): Department => byId.get(id)!
