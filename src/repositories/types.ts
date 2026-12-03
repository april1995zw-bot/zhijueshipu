import type { KetoState } from '../domain/types.ts'

export type KeyValueStore = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type KetoRepository = {
  load(): Promise<KetoState>
  save(state: KetoState): Promise<void>
}
