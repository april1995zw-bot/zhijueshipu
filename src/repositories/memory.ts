import { emptyState } from '../domain/state.ts'
import type { KetoState } from '../domain/types.ts'
import type { KetoRepository } from './types.ts'

export function createMemoryRepository(initial?: KetoState): KetoRepository {
  let state = initial ?? emptyState()
  return {
    async load() {
      return state
    },
    async save(next) {
      state = next
    },
  }
}
