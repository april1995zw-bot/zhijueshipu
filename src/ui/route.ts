import type { MealSlot, TrafficLight } from '../domain/types.ts'

export type TabId = 'today' | 'recipes' | 'record' | 'me'

export type Segment = 'recipes' | 'foods'

export type Screen =
  | { kind: 'main' }
  | { kind: 'log-food'; foodId: string | null }
  | { kind: 'recipe'; id: string }
  | { kind: 'edit-recipe'; id: string | null }
  | { kind: 'edit-food'; id: string | null }
  | { kind: 'markdown' }
  | { kind: 'shortcuts' }

export type Route = {
  tab: TabId
  date: string
  segment: Segment
  q: string
  meal: MealSlot | ''
  quick: boolean
  budget: boolean
  light: TrafficLight | ''
  screen: Screen
}

export function isMeal(value: string | null): value is MealSlot {
  return (
    value === 'breakfast' ||
    value === 'lunch' ||
    value === 'dinner' ||
    value === 'soup' ||
    value === 'drink' ||
    value === 'snack'
  )
}

function isTab(value: string | null): value is TabId {
  return value === 'today' || value === 'recipes' || value === 'record' || value === 'me'
}

function isLight(value: string | null): value is TrafficLight {
  return value === 'green' || value === 'yellow' || value === 'red'
}

function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return year > 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31
}

function screenFrom(params: URLSearchParams): Screen {
  const open = params.get('open')
  const id = params.get('id')
  if (open === 'log') return { kind: 'log-food', foodId: id }
  if (open === 'recipe' && id) return { kind: 'recipe', id }
  if (open === 'edit-recipe') return { kind: 'edit-recipe', id }
  if (open === 'edit-food') return { kind: 'edit-food', id }
  if (open === 'markdown') return { kind: 'markdown' }
  if (open === 'shortcuts') return { kind: 'shortcuts' }
  return { kind: 'main' }
}

export function parseRoute(search: string, today: string): Route {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const tabValue = params.get('tab')
  const mealValue = params.get('meal')
  const lightValue = params.get('light')
  return {
    tab: isTab(tabValue) ? tabValue : 'today',
    date: isIsoDate(params.get('date')) ? params.get('date')! : today,
    segment: params.get('seg') === 'foods' ? 'foods' : 'recipes',
    q: params.get('q') ?? '',
    meal: isMeal(mealValue) ? mealValue : '',
    quick: params.get('quick') === '1',
    budget: params.get('budget') === '1',
    light: isLight(lightValue) ? lightValue : '',
    screen: screenFrom(params),
  }
}

export function buildSearch(route: Route): string {
  const params = new URLSearchParams()
  params.set('tab', route.tab)
  params.set('date', route.date)
  if (route.segment !== 'recipes') params.set('seg', route.segment)
  if (route.q) params.set('q', route.q)
  if (route.meal) params.set('meal', route.meal)
  if (route.quick) params.set('quick', '1')
  if (route.budget) params.set('budget', '1')
  if (route.light) params.set('light', route.light)
  if (route.screen.kind === 'log-food') {
    params.set('open', 'log')
    if (route.screen.foodId) params.set('id', route.screen.foodId)
  } else if (route.screen.kind === 'recipe') {
    params.set('open', 'recipe')
    params.set('id', route.screen.id)
  } else if (route.screen.kind === 'edit-recipe') {
    params.set('open', 'edit-recipe')
    if (route.screen.id) params.set('id', route.screen.id)
  } else if (route.screen.kind === 'edit-food') {
    params.set('open', 'edit-food')
    if (route.screen.id) params.set('id', route.screen.id)
  } else if (route.screen.kind === 'markdown') {
    params.set('open', 'markdown')
  } else if (route.screen.kind === 'shortcuts') {
    params.set('open', 'shortcuts')
  }
  return params.toString()
}

export function hrefFor(route: Route): string {
  return `?${buildSearch(route)}`
}
