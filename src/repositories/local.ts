import { emptyState, isKetoState } from '../domain/state.ts'
import type { KetoRepository, KeyValueStore } from './types.ts'

export const STORAGE_KEY = 'ketolog.v1'

export function createLocalStorageRepository(storage: KeyValueStore, key = STORAGE_KEY): KetoRepository {
  return {
    async load() {
      const raw = storage.getItem(key)
      if (!raw) return emptyState()
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        throw new Error('本机记录损坏，无法读取。')
      }
      if (!isKetoState(parsed)) throw new Error('本机记录格式不对，无法读取。')
      return parsed
    },
    async save(state) {
      storage.setItem(key, JSON.stringify(state))
    },
  }
}
