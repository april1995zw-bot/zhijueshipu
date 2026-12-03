import { describe, expect, it } from 'vitest'
import { entryFromFood, foodShares, rescaleEntry } from './log.ts'
import { netCarbs } from './nutrients.ts'
import type { Food } from './types.ts'

const food: Food = {
  id: 'butter',
  name: '黄油',
  category: '油脂',
  per100g: { fat: 80, protein: 1, totalCarbs: 1, fiber: 0 },
  servingHint: '一瓷勺约10g',
  note: '测试',
}

describe('rescale', () => {
  it('uses base nutrients and does not take a catalog', () => {
    expect(rescaleEntry.length).toBe(2)
    const entry = entryFromFood({ id: '1', date: '2026-12-03', food, grams: 100 })
    expect(entry.nutrients.fat).toBeCloseTo(80)
    const half = rescaleEntry(entry, 50)
    expect(half.nutrients.fat).toBeCloseTo(40)
    expect(half.baseNutrients).toEqual(entry.baseNutrients)
    expect(half.amountLabel).toBe('50.0 g')
    const back = rescaleEntry(half, 100)
    expect(back.nutrients.fat).toBeCloseTo(80)
    expect(back.nutrients.protein).toBeCloseTo(entry.nutrients.protein)
  })
})

describe('foodShares', () => {
  it('merges the same food and gives each nutrient its own share of the day', () => {
    const entries = [
      entryFromFood({ id: '1', date: '2026-12-03', food, grams: 10 }),
      entryFromFood({ id: '2', date: '2026-12-03', food, grams: 10 }),
      {
        name: '鸡蛋',
        nutrients: { fat: 5, protein: 8, totalCarbs: 1, fiber: 0 },
      },
    ]
    const fat = foodShares(entries, (profile) => profile.fat)
    expect(fat.map((item) => item.name)).toEqual(['黄油', '鸡蛋'])
    expect(fat[0]?.grams).toBeCloseTo(16)
    expect(fat[0]?.share).toBeCloseTo(16 / 21)
    expect(fat[1]?.share).toBeCloseTo(5 / 21)
    const carb = foodShares(entries, netCarbs)
    expect(carb.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1)
    expect(foodShares([{ name: '黑咖啡', nutrients: { fat: 0, protein: 0, totalCarbs: 0, fiber: 0 } }], netCarbs)).toEqual([])
  })
})
