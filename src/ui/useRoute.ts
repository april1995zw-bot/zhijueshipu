import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildSearch, parseRoute, type Route } from './route.ts'

export function useRoute(today: string) {
  const [search, setSearch] = useState(() => window.location.search)
  const route = useMemo(() => parseRoute(search, today), [search, today])
  const routeRef = useRef(route)
  routeRef.current = route

  useEffect(() => {
    const onPop = () => setSearch(window.location.search)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const write = useCallback((mode: 'push' | 'replace', next: Route) => {
    const qs = buildSearch(next)
    const url = `${window.location.pathname}?${qs}${window.location.hash}`
    if (mode === 'push') window.history.pushState(null, '', url)
    else window.history.replaceState(null, '', url)
    setSearch(window.location.search)
  }, [])

  const go = useCallback(
    (patch: Partial<Route>, mode: 'push' | 'replace') => {
      write(mode, { ...routeRef.current, ...patch })
    },
    [write],
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.get('date')) write('replace', { ...routeRef.current, date: today })
  }, [today, write])

  return { route, go }
}
