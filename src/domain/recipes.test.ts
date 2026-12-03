import { describe, expect, it } from 'vitest'
import { netCarbs } from './nutrients.ts'
import { filterRecipes, perServing } from './recipes.ts'
import type { Food, Recipe } from './types.ts'

const foods: readonly Food[] = [
  {
    id: 'a',
    name: '甲',
    category: '肉类',
    per100g: { fat: 10, protein: 20, totalCarbs: 5, fiber: 1 },
    servingHint: '100g',
    ketoStatus: 'green',
    ketoNote: '测试',
  },
  {
    id: 'b',
    name: '乙',
    category: '蔬菜',
    per100g: { fat: 0, protein: 0, totalCarbs: 10, fiber: 4 },
    servingHint: '50g',
    ketoStatus: 'yellow',
    ketoNote: '测试',
  },
]

function recipe(patch: Partial<Recipe> & Pick<Recipe, 'id' | 'name'>): Recipe {
  return {
    meal: 'lunch',
    minutes: 10,
    servings: 2,
    ingredients: [
      { foodId: 'a', grams: 100 },
      { foodId: 'b', grams: 50 },
    ],
    steps: ['做'],
    tips: '别糊',
    ...patch,
  }
}

describe('recipe aggregation', () => {
  it('averages ingredient nutrients per serving', () => {
    const profile = perServing(recipe({ id: 'r', name: '测试菜' }), foods)
    expect(profile).not.toBeNull()
    if (!profile) return
    expect(profile.fat).toBeCloseTo(5)
    expect(profile.protein).toBeCloseTo(10)
    expect(profile.totalCarbs).toBeCloseTo(5)
    expect(profile.fiber).toBeCloseTo(1.5)
    expect(netCarbs(profile)).toBeCloseTo(3.5)
  })
})

describe('recipe filters', () => {
  const onlyA = [{ foodId: 'a', grams: 100 }]
  const list = [
    recipe({ id: 'fast', name: '快手甲', meal: 'breakfast', minutes: 10, tips: '快点', ingredients: onlyA }),
    recipe({ id: 'slow', name: '慢炖汤', meal: 'soup', minutes: 40, tips: '久一点', ingredients: onlyA }),
    recipe({
      id: 'heavy',
      name: '高碳',
      minutes: 10,
      servings: 1,
      ingredients: [{ foodId: 'b', grams: 200 }],
    }),
  ]

  it('filters by meal, minutes, and keyword', () => {
    expect(
      filterRecipes(list, { keyword: '快手', meal: null, maxMinutes: null, remainingNet: null, foods }).map(
        (item) => item.id,
      ),
    ).toEqual(['fast'])
    expect(
      filterRecipes(list, { keyword: '乙', meal: null, maxMinutes: null, remainingNet: null, foods }).map(
        (item) => item.id,
      ),
    ).toEqual(['heavy'])
    expect(
      filterRecipes(list, { keyword: '', meal: 'soup', maxMinutes: null, remainingNet: null, foods }).map(
        (item) => item.id,
      ),
    ).toEqual(['slow'])
    expect(
      filterRecipes(list, { keyword: '', meal: null, maxMinutes: 15, remainingNet: null, foods }).map(
        (item) => item.id,
      ),
    ).toEqual(['fast', 'heavy'])
  })

  it('filters by remaining net carbs for one serving', () => {
    const ids = filterRecipes(list, {
      keyword: '',
      meal: null,
      maxMinutes: null,
      remainingNet: 4,
      foods,
    }).map((item) => item.id)
    expect(ids).toContain('fast')
    expect(ids).not.toContain('heavy')
  })
})
