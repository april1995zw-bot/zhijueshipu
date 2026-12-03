import { describe, expect, it } from 'vitest'
import { emptyState, isKetoState } from '../domain/state.ts'
import { STORAGE_KEY, createLocalStorageRepository } from './local.ts'
import { createMemoryRepository } from './memory.ts'
import type { KeyValueStore } from './types.ts'

function memoryStore(): KeyValueStore & { dump(): string | null } {
  let raw: string | null = null
  return {
    getItem() {
      return raw
    },
    setItem(_key, value) {
      raw = value
    },
    dump() {
      return raw
    },
  }
}

describe('repositories', () => {
  it('round-trips state in memory and in a storage object', async () => {
    const memory = createMemoryRepository()
    expect(isKetoState(await memory.load())).toBe(true)
    const next = { ...emptyState(), entries: [] }
    await memory.save(next)
    expect(await memory.load()).toEqual(next)

    const storage = memoryStore()
    const local = createLocalStorageRepository(storage)
    expect((await local.load()).version).toBe(1)
    await local.save(next)
    const again = createLocalStorageRepository(storage)
    expect(await again.load()).toEqual(next)
  })

  it('keeps the storage key and fills missing policy and sensation fields', async () => {
    const storage = memoryStore()
    const legacy = {
      version: 1,
      policy: { netCarbLimit: 20, fatRatio: 0.75, proteinRatio: 0.2, carbRatio: 0.05 },
      customFoods: [
        {
          id: 'mine',
          name: '自拌油',
          category: '油脂',
          per100g: { fat: 100, protein: 0, totalCarbs: 0, fiber: 0 },
          servingHint: '一勺',
          ketoStatus: 'green',
          ketoNote: '纯脂肪。',
        },
      ],
      customRecipes: [],
      entries: [],
      presets: [],
      weights: [],
      water: [],
      electrolytes: [],
      shortcuts: emptyState().shortcuts,
    }
    storage.setItem('ketolog.v1', JSON.stringify(legacy))
    const loaded = await createLocalStorageRepository(storage).load()
    expect(loaded.policy.name).toBe('严格生酮')
    expect(loaded.customFoods[0]?.note).toBe('纯脂肪。')
    expect('ketoStatus' in loaded.customFoods[0]).toBe(false)
    expect(loaded.dayLogs).toEqual([])
    expect(STORAGE_KEY).toBe('ketolog.v1')
  })

  it('rejects a broken payload', async () => {
    const storage = memoryStore()
    storage.setItem('ketolog.v1', '{')
    await expect(createLocalStorageRepository(storage).load()).rejects.toThrow(/损坏/)
    storage.setItem('ketolog.v1', '{"version":2}')
    await expect(createLocalStorageRepository(storage).load()).rejects.toThrow(/格式/)
  })
})
