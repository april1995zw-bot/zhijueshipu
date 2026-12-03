import { createContext, useContext, type ReactNode } from 'react'
import type { Food, FoodLogEntry, KetoState, Recipe } from '../domain/types.ts'
import type { Route } from './route.ts'

export type UndoEntry = {
  entry: FoodLogEntry
  index: number
}

export type AppApi = {
  state: KetoState
  today: string
  route: Route
  go: (patch: Partial<Route>, mode: 'push' | 'replace') => void
  foods: readonly Food[]
  recipes: readonly Recipe[]
  saveError: string | null
  notice: string
  notify: (message: string) => void
  update: (fn: (current: KetoState) => KetoState) => void
  replaceAll: (next: KetoState) => void
  undo: UndoEntry | null
  deleteEntry: (entry: FoodLogEntry) => void
  restoreEntry: () => void
  dismissUndo: () => void
}

const AppContext = createContext<AppApi | null>(null)

export function AppProvider({ value, children }: { value: AppApi; children: ReactNode }) {
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppApi {
  const value = useContext(AppContext)
  if (!value) throw new Error('KetoLog 界面缺少数据。')
  return value
}
