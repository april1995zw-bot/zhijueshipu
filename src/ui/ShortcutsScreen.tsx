import { useState } from 'react'
import { defaultShortcuts } from '../domain/state.ts'
import type { ElectrolyteShortcut } from '../domain/types.ts'
import { useApp } from './context.tsx'
import { newId } from './id.ts'
import { readNumber } from './number.ts'
import { BackButton, useBeforeUnload } from './widgets.tsx'

type Row = {
  id: string
  label: string
  sodiumMg: string
  potassiumMg: string
  magnesiumMg: string
}

function toRow(shortcut: ElectrolyteShortcut): Row {
  return {
    id: shortcut.id,
    label: shortcut.label,
    sodiumMg: String(shortcut.sodiumMg),
    potassiumMg: String(shortcut.potassiumMg),
    magnesiumMg: String(shortcut.magnesiumMg),
  }
}

export function ShortcutsScreen() {
  const { state, go, update, notify } = useApp()
  const [rows, setRows] = useState<Row[]>(() => state.shortcuts.map(toRow))
  const [initial] = useState(() => JSON.stringify(state.shortcuts.map(toRow)))
  const [error, setError] = useState('')
  const [armed, setArmed] = useState<string | null>(null)
  const dirty = JSON.stringify(rows) !== initial
  useBeforeUnload(dirty)

  function back() {
    go({ tab: 'record', screen: { kind: 'main' } }, 'push')
  }

  function save(): boolean {
    const next: ElectrolyteShortcut[] = []
    for (const row of rows) {
      const label = row.label.trim()
      const sodiumMg = readNumber(row.sodiumMg)
      const potassiumMg = readNumber(row.potassiumMg)
      const magnesiumMg = readNumber(row.magnesiumMg)
      if (!label) {
        setError('每个快捷都要有名字。')
        return false
      }
      if (
        sodiumMg === null ||
        potassiumMg === null ||
        magnesiumMg === null ||
        sodiumMg < 0 ||
        potassiumMg < 0 ||
        magnesiumMg < 0
      ) {
        setError('毫克要是大于或等于 0 的数字。')
        return false
      }
      next.push({ id: row.id, label, sodiumMg, potassiumMg, magnesiumMg })
    }
    update((current) => ({ ...current, shortcuts: next }))
    notify('已保存快捷')
    setError('')
    return true
  }

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault()
        if (save()) back()
      }}
    >
      <BackButton onClick={() => (dirty ? setError('修改还没保存。可以保存，或放弃。') : back())} />
      <h1>电解质快捷</h1>
      {rows.map((row, index) => (
        <fieldset key={row.id} className="stack section">
          <legend>快捷 {index + 1}</legend>
          <div className="field">
            <label htmlFor={`sc-label-${row.id}`}>名字</label>
            <input
              id={`sc-label-${row.id}`}
              name={`sc-label-${row.id}`}
              autoComplete="off"
              value={row.label}
              onChange={(event) =>
                setRows(rows.map((item) => (item.id === row.id ? { ...item, label: event.target.value } : item)))
              }
            />
          </div>
          <div className="field">
            <label htmlFor={`sc-na-${row.id}`}>钠（mg）</label>
            <input
              id={`sc-na-${row.id}`}
              name={`sc-na-${row.id}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="1"
              autoComplete="off"
              value={row.sodiumMg}
              onChange={(event) =>
                setRows(rows.map((item) => (item.id === row.id ? { ...item, sodiumMg: event.target.value } : item)))
              }
            />
          </div>
          <div className="field">
            <label htmlFor={`sc-k-${row.id}`}>钾（mg）</label>
            <input
              id={`sc-k-${row.id}`}
              name={`sc-k-${row.id}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="1"
              autoComplete="off"
              value={row.potassiumMg}
              onChange={(event) =>
                setRows(rows.map((item) => (item.id === row.id ? { ...item, potassiumMg: event.target.value } : item)))
              }
            />
          </div>
          <div className="field">
            <label htmlFor={`sc-mg-${row.id}`}>镁（mg）</label>
            <input
              id={`sc-mg-${row.id}`}
              name={`sc-mg-${row.id}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="1"
              autoComplete="off"
              value={row.magnesiumMg}
              onChange={(event) =>
                setRows(rows.map((item) => (item.id === row.id ? { ...item, magnesiumMg: event.target.value } : item)))
              }
            />
          </div>
          {armed === row.id ? (
            <div className="actions">
              <button type="button" onClick={() => setRows(rows.filter((item) => item.id !== row.id))}>
                确认删除
              </button>
              <button type="button" onClick={() => setArmed(null)}>
                取消
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setArmed(row.id)}>
              删除这个快捷
            </button>
          )}
        </fieldset>
      ))}
      {error ? <p className="error">{error}</p> : null}
      {dirty && error === '修改还没保存。可以保存，或放弃。' ? (
        <div className="actions">
          <button type="submit">保存并返回</button>
          <button type="button" onClick={back}>
            放弃修改
          </button>
        </div>
      ) : null}
      <div className="actions">
        <button
          type="button"
          onClick={() =>
            setRows([...rows, { id: newId(), label: '', sodiumMg: '0', potassiumMg: '0', magnesiumMg: '0' }])
          }
        >
          加一个快捷
        </button>
        <button type="button" onClick={() => setRows(defaultShortcuts().map(toRow))}>
          恢复默认三项
        </button>
      </div>
      <button type="submit" className="primary wide">
        保存快捷
      </button>
    </form>
  )
}
