import { useMemo, useState } from 'react'
import { FOODS } from '../data/foods.ts'
import { RECIPES } from '../data/recipes.ts'
import type { FoodLogEntry } from '../domain/types.ts'
import type { KetoRepository } from '../repositories/types.ts'
import { todayISO } from './clock.ts'
import { AppProvider, useApp, type UndoEntry } from './context.tsx'
import { FoodEditScreen, FoodsScreen, LogFoodScreen } from './FoodScreens.tsx'
import { MeScreen } from './MeScreen.tsx'
import { MarkdownScreen, RecipeDetailScreen, RecipeEditScreen, RecipesScreen } from './RecipeScreens.tsx'
import { RecordScreen } from './RecordScreen.tsx'
import { ShortcutsScreen } from './ShortcutsScreen.tsx'
import { useKetoStore } from './store.tsx'
import { TodayScreen } from './TodayScreen.tsx'
import { useRoute } from './useRoute.ts'
import { onLink, tabHref } from './widgets.tsx'

function Screen() {
  const { route } = useApp()
  const screen = route.screen
  if (screen.kind === 'log-food') return <LogFoodScreen />
  if (screen.kind === 'recipe') return <RecipeDetailScreen id={screen.id} />
  if (screen.kind === 'edit-recipe') return <RecipeEditScreen id={screen.id} />
  if (screen.kind === 'edit-food') return <FoodEditScreen id={screen.id} />
  if (screen.kind === 'markdown') return <MarkdownScreen />
  if (screen.kind === 'shortcuts') return <ShortcutsScreen />
  if (route.tab === 'recipes') return route.segment === 'foods' ? <FoodsScreen /> : <RecipesScreen />
  if (route.tab === 'record') return <RecordScreen />
  if (route.tab === 'me') return <MeScreen />
  return <TodayScreen />
}

function TabBar() {
  const { route, go } = useApp()
  const tabs = [
    ['today', '今日'],
    ['recipes', '食谱'],
    ['record', '体知'],
    ['me', '策略与导出'],
  ] as const
  return (
    <nav className="tabs" aria-label="主要">
      {tabs.map(([id, label]) => (
        <a
          key={id}
          href={tabHref(route, id)}
          aria-current={route.tab === id ? 'page' : undefined}
          onClick={onLink(() => go({ tab: id, screen: { kind: 'main' } }, 'push'))}
        >
          {label}
        </a>
      ))}
    </nav>
  )
}

export function App({ repo }: { repo: KetoRepository }) {
  const store = useKetoStore(repo)
  const today = todayISO(new Date())
  const { route, go } = useRoute(today)
  const [undo, setUndo] = useState<UndoEntry | null>(null)
  const foods = useMemo(() => [...FOODS, ...(store.state?.customFoods ?? [])], [store.state])
  const recipes = useMemo(() => [...RECIPES, ...(store.state?.customRecipes ?? [])], [store.state])

  if (store.loading || !store.state) {
    return (
      <>
        <a className="skip" href="#main">
          跳到主要内容
        </a>
        <main id="main" tabIndex={-1} className="main">
          <h1 translate="no">知觉食谱 · Percept</h1>
          <p className="muted">饮食与身体记录</p>
          {store.loadError ? (
            <>
              <p>{store.loadError}</p>
              <button type="button" onClick={store.reload}>
                重试
              </button>
            </>
          ) : (
            <p>正在读取本机记录…</p>
          )}
        </main>
      </>
    )
  }

  const state = store.state

  const api = {
    state,
    today,
    route,
    go,
    foods,
    recipes,
    saveError: store.saveError,
    notice: store.notice,
    notify: store.notify,
    update: store.update,
    replaceAll: store.replace,
    undo,
    deleteEntry(entry: FoodLogEntry) {
      let index = -1
      store.update((current) => {
        index = current.entries.findIndex((item) => item.id === entry.id)
        if (index < 0) return current
        return { ...current, entries: current.entries.filter((item) => item.id !== entry.id) }
      })
      if (index >= 0) setUndo({ entry, index })
    },
    restoreEntry() {
      if (!undo) return
      const item = undo
      setUndo(null)
      store.update((current) => {
        const entries = [...current.entries]
        entries.splice(Math.min(item.index, entries.length), 0, item.entry)
        return { ...current, entries }
      })
      store.notify('已撤销删除')
    },
    dismissUndo() {
      setUndo(null)
    },
  }

  const mainClass =
    route.screen.kind === 'main' ? 'main has-tabs' : route.screen.kind === 'recipe' ? 'main has-dock' : 'main'

  return (
    <AppProvider value={api}>
      <a className="skip" href="#main">
        跳到主要内容
      </a>
      <div className="app">
        <main id="main" tabIndex={-1} className={mainClass}>
          <p className={store.notice ? 'note' : 'sr'} aria-live="polite">
            {store.notice}
          </p>
          <p className={store.saveError ? 'error' : 'sr'} aria-live="polite">
            {store.saveError}
          </p>
          <div className={undo ? 'banner' : 'sr'} aria-live="polite">
            {undo ? (
              <>
                <p className="wrap">已删掉「{undo.entry.name}」</p>
                <div className="actions">
                  <button type="button" onClick={api.restoreEntry}>
                    撤销
                  </button>
                  <button type="button" onClick={api.dismissUndo}>
                    关闭
                  </button>
                </div>
              </>
            ) : null}
          </div>
          <Screen />
        </main>
        {route.screen.kind === 'main' ? <TabBar /> : null}
      </div>
    </AppProvider>
  )
}
