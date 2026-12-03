import { describe, expect, it } from 'vitest'
import { carbSignal, ketoFit, withinRemaining } from './policy.ts'

describe('carb signal', () => {
  it('warns at 0.8 and at 1.0, and goes over just above 1', () => {
    expect(carbSignal(0, 20)).toBe('ok')
    expect(carbSignal(15.9, 20)).toBe('ok')
    expect(carbSignal(16, 20)).toBe('warn')
    expect(carbSignal(20, 20)).toBe('warn')
    expect(carbSignal(20.1, 20)).toBe('over')
  })
})

describe('keto fit', () => {
  it('labels a high-fat profile, a high-protein profile, a high-net profile, and black coffee', () => {
    expect(ketoFit({ fat: 20, protein: 2, totalCarbs: 1, fiber: 0 })).toBe('黄金生酮')
    expect(ketoFit({ fat: 2, protein: 30, totalCarbs: 1, fiber: 0 })).toBe('高蛋白低碳')
    expect(ketoFit({ fat: 10, protein: 10, totalCarbs: 20, fiber: 0 })).toBe('需控量')
    expect(ketoFit({ fat: 0, protein: 0, totalCarbs: 0, fiber: 0 })).toBe('黄金生酮')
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
