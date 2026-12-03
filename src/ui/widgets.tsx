import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { format1, macroCalories, macroRatios, netCarbs } from '../domain/nutrients.ts'
import type { CarbSignal, DietFit, MacroRatios, NutrientProfile, TrafficLight } from '../domain/types.ts'
import { STATUS_LABEL } from './labels.ts'
import { hrefFor, type Route } from './route.ts'
import { useApp } from './context.tsx'

export function onLink(action: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    action()
  }
}

export function signalClass(signal: CarbSignal): string {
  if (signal === 'over') return 'is-over'
  if (signal === 'warn') return 'is-warn'
  return 'is-ok'
}

export function statusClass(status: TrafficLight): string {
  if (status === 'red') return 'is-over'
  if (status === 'yellow') return 'is-warn'
  return 'is-ok'
}

export function StatusText({ status }: { status: TrafficLight }) {
  return <span className={`status-dot ${statusClass(status)}`}>{STATUS_LABEL[status]}</span>
}

export function FitText({ fit }: { fit: DietFit }) {
  return <span className="tag">{fit}</span>
}

export function SearchField({ id, label, placeholder }: { id: string; label: string; placeholder: string }) {
  const { route, go } = useApp()
  const [draft, setDraft] = useState(route.q)
  const composing = useRef(false)
  useEffect(() => {
    if (!composing.current) setDraft(route.q)
  }, [route.q])
  return (
    <Field id={id} label={label}>
      <input
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={draft}
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={(event) => {
          composing.current = false
          const value = event.currentTarget.value
          setDraft(value)
          go({ q: value }, 'replace')
        }}
        onChange={(event) => {
          const value = event.target.value
          setDraft(value)
          if (!composing.current) go({ q: value }, 'replace')
        }}
      />
    </Field>
  )
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  )
}

export function MacroBar({ label, ratios }: { label: string; ratios: MacroRatios }) {
  const fat = Math.max(0, ratios.fat) * 100
  const protein = Math.max(0, ratios.protein) * 100
  const carb = Math.max(0, ratios.carb) * 100
  const caption = `${label}：脂肪 ${format1(fat)}%，蛋白质 ${format1(protein)}%，净碳水 ${format1(carb)}%`
  return (
    <div className="bar-block">
      <p>{label}</p>
      <div className="bar" role="img" aria-label={caption}>
        <span className="seg-fat" style={{ width: `${fat}%` }} />
        <span className="seg-pro" style={{ width: `${protein}%` }} />
        <span className="seg-carb" style={{ width: `${carb}%` }} />
      </div>
    </div>
  )
}

export function ProfileList({ profile }: { profile: NutrientProfile }) {
  const ratios = macroRatios(profile)
  return (
    <dl className="stats">
      <div>
        <dt>热量</dt>
        <dd className="num">{format1(macroCalories(profile))}</dd>
        <dd>kcal</dd>
      </div>
      <div>
        <dt>脂肪</dt>
        <dd className="num">{format1(profile.fat)} g</dd>
        <dd className="num">{format1(ratios.fat * 100)}%</dd>
      </div>
      <div>
        <dt>蛋白质</dt>
        <dd className="num">{format1(profile.protein)} g</dd>
        <dd className="num">{format1(ratios.protein * 100)}%</dd>
      </div>
      <div>
        <dt>净碳水</dt>
        <dd className="num">{format1(netCarbs(profile))} g</dd>
        <dd className="num">{format1(ratios.carb * 100)}%</dd>
      </div>
    </dl>
  )
}

export function BackButton({ onClick, label = '返回' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick}>
      {label}
    </button>
  )
}

export function LeaveChoice({
  onSave,
  onDiscard,
  onStay,
}: {
  onSave: () => void
  onDiscard: () => void
  onStay: () => void
}) {
  return (
    <div className="banner">
      <p>修改还没保存。</p>
      <div className="actions">
        <button type="button" onClick={onSave}>
          保存并返回
        </button>
        <button type="button" onClick={onDiscard}>
          放弃修改
        </button>
        <button type="button" onClick={onStay}>
          继续编辑
        </button>
      </div>
    </div>
  )
}

export function useBeforeUnload(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const onBefore = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBefore)
    return () => window.removeEventListener('beforeunload', onBefore)
  }, [dirty])
}

export function CatalogSwitch() {
  const { route, go } = useApp()
  const recipesHref = hrefFor({ ...route, segment: 'recipes', screen: { kind: 'main' } })
  const foodsHref = hrefFor({ ...route, segment: 'foods', screen: { kind: 'main' } })
  return (
    <div className="segment" role="tablist" aria-label="食谱或食材">
      <a
        href={recipesHref}
        role="tab"
        aria-selected={route.segment === 'recipes'}
        onClick={onLink(() => go({ segment: 'recipes', screen: { kind: 'main' } }, 'push'))}
      >
        食谱
      </a>
      <a
        href={foodsHref}
        role="tab"
        aria-selected={route.segment === 'foods'}
        onClick={onLink(() => go({ segment: 'foods', screen: { kind: 'main' } }, 'push'))}
      >
        食材
      </a>
    </div>
  )
}

export function tabHref(route: Route, tab: Route['tab']): string {
  return hrefFor({ ...route, tab, screen: { kind: 'main' } })
}
