import { describe, expect, it } from 'vitest'
import { carbSignal, dietFit, foodLight, STRICT_POLICY, withinRemaining } from './policy.ts'
import type { DietPolicy, NutrientProfile } from './types.ts'

const moderate: DietPolicy = {
  id: 'moderate-low-carb',
  name: '温和低碳',
  netCarbLimit: 50,
  fatRatio: 0.6,
  proteinRatio: 0.25,
  carbRatio: 0.15,
  greenMax: 10,
  yellowMax: 25,
}

const balanced: DietPolicy = {
  id: 'balanced-control',
  name: '均衡控糖',
  netCarbLimit: 100,
  fatRatio: 0.35,
  proteinRatio: 0.3,
  carbRatio: 0.35,
  greenMax: 20,
  yellowMax: 40,
}

const starch: NutrientProfile = { fat: 0, protein: 0, totalCarbs: 18, fiber: 0 }
const hearty: NutrientProfile = { fat: 20, protein: 5, totalCarbs: 12, fiber: 0 }

describe('carb signal', () => {
  it('warns at 0.8 and at 1.0, and goes over just above 1', () => {
    expect(carbSignal(0, 20)).toBe('ok')
    expect(carbSignal(15.9, 20)).toBe('ok')
    expect(carbSignal(16, 20)).toBe('warn')
    expect(carbSignal(20, 20)).toBe('warn')
    expect(carbSignal(20.1, 20)).toBe('over')
  })
})

describe('food light follows the active policy', () => {
  it('changes the same per-100g profile across the three caps', () => {
    expect(foodLight(starch, STRICT_POLICY)).toBe('red')
    expect(foodLight(starch, moderate)).toBe('yellow')
    expect(foodLight(starch, balanced)).toBe('green')
    expect(foodLight({ fat: 0, protein: 0, totalCarbs: 5, fiber: 0 }, STRICT_POLICY)).toBe('green')
    expect(foodLight({ fat: 0, protein: 0, totalCarbs: 15, fiber: 0 }, STRICT_POLICY)).toBe('yellow')
    expect(foodLight({ fat: 0, protein: 0, totalCarbs: 15.1, fiber: 0 }, STRICT_POLICY)).toBe('red')
  })
})

describe('diet fit follows the active policy', () => {
  it('relabels one profile when the carb cap changes, and keeps the other labels', () => {
    expect(dietFit(hearty, STRICT_POLICY)).toBe('需控量')
    expect(dietFit(hearty, moderate)).toBe('契合当前策略')
    expect(dietFit({ fat: 2, protein: 30, totalCarbs: 1, fiber: 0 }, STRICT_POLICY)).toBe('高蛋白低碳')
    expect(dietFit({ fat: 0, protein: 0, totalCarbs: 0, fiber: 0 }, STRICT_POLICY)).toBe('契合当前策略')
  })
})

describe('remaining budget', () => {
  it('matches one serving against remaining net carbs', () => {
    expect(withinRemaining(5, 5)).toBe(true)
    expect(withinRemaining(5.1, 5)).toBe(false)
    expect(withinRemaining(0, 0)).toBe(true)
    expect(withinRemaining(0.1, 0)).toBe(false)
    expect(withinRemaining(0, -1)).toBe(false)
    expect(withinRemaining(4, -0.1)).toBe(false)
  })
})
