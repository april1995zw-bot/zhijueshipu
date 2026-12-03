import { describe, expect, it } from 'vitest'
import { addDays, monthGrid, shiftMonth } from './dates.ts'

describe('addDays', () => {
  it('crosses month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-12-03', 0)).toBe('2026-12-03')
  })
})

describe('month', () => {
  it('keeps the day when the month changes and clamps short months', () => {
    expect(shiftMonth('2026-12-03', 1)).toBe('2027-01-03')
    expect(shiftMonth('2026-01-31', -1)).toBe('2025-12-31')
    expect(shiftMonth('2026-03-31', -1)).toBe('2026-02-28')
    expect(shiftMonth('2024-03-31', -1)).toBe('2024-02-29')
  })

  it('starts the week on Sunday', () => {
    const grid = monthGrid('2026-12-03')
    expect(grid[0]).toBeNull()
    expect(grid[1]).toBeNull()
    expect(grid[2]).toBe('2026-12-01')
    expect(grid.filter((cell) => cell !== null)).toHaveLength(31)
    expect(grid.length % 7).toBe(0)
  })
})
