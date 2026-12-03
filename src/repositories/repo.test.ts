import { describe, expect, it } from 'vitest'
import { emptyState, isKetoState } from '../domain/state.ts'
import { createLocalStorageRepository } from './local.ts'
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

  it('rejects a broken payload', async () => {
    const storage = memoryStore()
    storage.setItem('ketolog.v1', '{')
    await expect(createLocalStorageRepository(storage).load()).rejects.toThrow(/损坏/)
    storage.setItem('ketolog.v1', '{"version":2}')
    await expect(createLocalStorageRepository(storage).load()).rejects.toThrow(/格式/)
  })
})
