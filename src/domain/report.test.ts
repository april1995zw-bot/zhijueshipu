import { describe, expect, it } from 'vitest'
import { buildAgentReport } from './report.ts'
import { DEFAULT_POLICY } from './policy.ts'
import type { FoodLogEntry } from './types.ts'

function entry(name: string, totalCarbs: number): FoodLogEntry {
  return {
    id: name,
    date: '2026-12-03',
    name,
    quantity: 1,
    unit: 'serving',
    amountLabel: '1.0 份',
    baseNutrients: { fat: 10, protein: 10, totalCarbs, fiber: 0 },
    nutrients: { fat: 10, protein: 10, totalCarbs, fiber: 0 },
    source: 'recipe',
    sourceId: 'r',
  }
}

describe('agent report', () => {
  it('includes policy, ratios, remaining, and a food line', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      policy: DEFAULT_POLICY,
      entries: [entry('煎蛋', 2)],
      weights: [{ date: '2026-12-03', kg: 70 }],
      water: [{ date: '2026-12-03', ml: 500 }],
      electrolytes: [{ date: '2026-12-03', sodiumMg: 800, potassiumMg: 0, magnesiumMg: 0 }],
    })
    expect(text).toContain('20.0')
    expect(text).toContain('75.0')
    expect(text).toContain('目标比例')
    expect(text).toContain('实际比例')
    expect(text).toContain('剩余')
    expect(text).toContain('煎蛋')
  })

  it('says 超出 when net carbs pass the limit', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      policy: DEFAULT_POLICY,
      entries: [entry('米饭', 30)],
      weights: [],
      water: [],
      electrolytes: [],
    })
    expect(text).toContain('超出')
    expect(text).toContain('米饭')
  })
})
