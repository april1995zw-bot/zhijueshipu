import { describe, expect, it } from 'vitest'
import { format1, macroCalories, macroRatios, netCarbs, scaleProfile, sumProfiles } from './nutrients.ts'
import type { NutrientProfile } from './types.ts'

const known: NutrientProfile = { fat: 10, protein: 5, totalCarbs: 4, fiber: 1 }

describe('nutrients', () => {
  it('clamps net carbs at zero when fiber exceeds carbs', () => {
    expect(netCarbs({ fat: 1, protein: 1, totalCarbs: 2, fiber: 5 })).toBe(0)
    expect(macroCalories({ fat: 0, protein: 0, totalCarbs: 2, fiber: 5 })).toBe(0)
  })

  it('computes calories and ratios for a known profile', () => {
    expect(netCarbs(known)).toBe(3)
    expect(macroCalories(known)).toBe(122)
    const ratios = macroRatios(known)
    expect(ratios.fat).toBeCloseTo(90 / 122)
    expect(ratios.protein).toBeCloseTo(20 / 122)
    expect(ratios.carb).toBeCloseTo(12 / 122)
  })

  it('makes ratios sum to 1', () => {
    const ratios = macroRatios(known)
    expect(ratios.fat + ratios.protein + ratios.carb).toBeCloseTo(1)
  })

  it('returns zero ratios for a zero profile', () => {
    const zero: NutrientProfile = { fat: 0, protein: 0, totalCarbs: 0, fiber: 0 }
    expect(macroCalories(zero)).toBe(0)
    expect(macroRatios(zero)).toEqual({ fat: 0, protein: 0, carb: 0 })
  })

  it('sums and scales profiles', () => {
    const piece: NutrientProfile = { fat: 1, protein: 2, totalCarbs: 3, fiber: 4 }
    expect(scaleProfile(piece, 2)).toEqual({ fat: 2, protein: 4, totalCarbs: 6, fiber: 8 })
    expect(sumProfiles([piece, piece])).toEqual({ fat: 2, protein: 4, totalCarbs: 6, fiber: 8 })
    expect(sumProfiles([])).toEqual({ fat: 0, protein: 0, totalCarbs: 0, fiber: 0 })
  })

  it('formats one decimal with Math.round', () => {
    expect(format1(1.24)).toBe('1.2')
    expect(format1(1.26)).toBe('1.3')
  })
})
