import { useCallback, useEffect, useRef, useState } from 'react'
import type { KetoState } from '../domain/types.ts'
import type { KetoRepository } from '../repositories/types.ts'

export function useKetoStore(repo: KetoRepository) {
  const repoRef = useRef(repo)
  const stateRef = useRef<KetoState | null>(null)
  const chain = useRef(Promise.resolve())
  const [state, setState] = useState<KetoState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    void repoRef.current.load().then(
      (next) => {
        stateRef.current = next
        setState(next)
        setLoading(false)
      },
      (error: unknown) => {
        setLoadError(error instanceof Error ? error.message : '读取失败')
        setLoading(false)
      },
    )
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const persist = useCallback((next: KetoState) => {
    stateRef.current = next
    setState(next)
    setSaveError(null)
    chain.current = chain.current
      .catch(() => undefined)
      .then(async () => {
        const snapshot = stateRef.current
        if (!snapshot) return
        try {
          await repoRef.current.save(snapshot)
        } catch (error: unknown) {
          setSaveError(error instanceof Error ? error.message : '没有写入本机。')
        }
      })
  }, [])

  const update = useCallback(
    (fn: (current: KetoState) => KetoState) => {
      const current = stateRef.current
      if (!current) return
      persist(fn(current))
    },
    [persist],
  )

  const notify = useCallback((message: string) => {
    setNotice('')
    window.setTimeout(() => setNotice(message), 30)
  }, [])

  return { state, loading, loadError, saveError, notice, update, replace: persist, reload: load, notify }
}
