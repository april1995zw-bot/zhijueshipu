import { describe, expect, it } from 'vitest'
import { entryFromFood, rescaleEntry } from './log.ts'
import type { Food } from './types.ts'

const food: Food = {
  id: 'butter',
  name: '黄油',
  category: '油脂',
  per100g: { fat: 80, protein: 1, totalCarbs: 1, fiber: 0 },
  servingHint: '一瓷勺约10g',
  ketoStatus: 'green',
  ketoNote: '测试',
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
