import { describe, expect, it } from 'vitest'
import { buildAgentReport } from './report.ts'
import { STRICT_POLICY } from './policy.ts'
import type { DietPolicy, FoodLogEntry } from './types.ts'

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

describe('agent report', () => {
  it('includes policy, ratios, remaining, and a food line', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      today: '2026-12-03',
      policy: STRICT_POLICY,
      dayLogs: [],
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
    expect(text).toContain('身体知觉：没有记录')
  })

  it('says 超出 when net carbs pass the limit', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      today: '2026-12-03',
      policy: STRICT_POLICY,
      dayLogs: [],
      entries: [entry('米饭', 30)],
      weights: [],
      water: [],
      electrolytes: [],
    })
    expect(text).toContain('超出')
    expect(text).toContain('米饭')
  })

  it('uses strict keto and an empty sensation when an old day has neither', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      today: '2026-12-04',
      policy: moderate,
      dayLogs: [],
      entries: [entry('煎蛋', 2)],
      weights: [],
      water: [],
      electrolytes: [],
    })
    expect(text).toContain('当前策略')
    expect(text).toContain('温和低碳')
    expect(text).toContain('当日策略：严格生酮')
    expect(text).toContain('上限 20.0 g')
    expect(text).toContain('身体知觉：没有记录')
    expect(text).not.toContain('头脑清明')
  })

  it('prints sensation tags and a note when the day has them', () => {
    const text = buildAgentReport({
      endDate: '2026-12-03',
      days: 1,
      today: '2026-12-03',
      policy: STRICT_POLICY,
      dayLogs: [{ date: '2026-12-03', sensation: { tags: ['头脑清明', '饭后犯困'], note: '午饭后想睡' } }],
      entries: [],
      weights: [],
      water: [],
      electrolytes: [],
    })
    expect(text).toContain('身体知觉：头脑清明、饭后犯困。备注：午饭后想睡')
  })
})
