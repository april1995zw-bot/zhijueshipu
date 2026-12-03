import { useRef, useState, type FormEvent } from 'react'
import { FOODS } from '../data/foods.ts'
import { entryFromFood, profileForGrams } from '../domain/log.ts'
import type { Food, KetoStatus } from '../domain/types.ts'
import { formatDay } from './format.ts'
import { newId } from './id.ts'
import { STATUS_LABEL } from './labels.ts'
import { readNumber } from './number.ts'
import { useApp } from './context.tsx'
import { BackButton, CatalogSwitch, Field, LeaveChoice, ProfileList, SearchField, StatusText, useBeforeUnload } from './widgets.tsx'

const LIGHTS: readonly { id: KetoStatus | ''; label: string }[] = [
  { id: '', label: '全部' },
  { id: 'green', label: '绿灯' },
  { id: 'yellow', label: '黄灯' },
  { id: 'red', label: '红灯' },
]

function visibleFoods(foods: readonly Food[], query: string, light: KetoStatus | ''): Food[] {
  const keyword = query.trim()
  return foods.filter((food) => {
    if (light && food.ketoStatus !== light) return false
    if (!keyword) return true
    return food.name.includes(keyword) || food.category.includes(keyword)
  })
}

export function FoodList({
  onPick,
}: {
  onPick: (id: string) => void
}) {
  const { foods, route, go, state } = useApp()
  const shown = visibleFoods(foods, route.q, route.light)
  const customIds = new Set(state.customFoods.map((food) => food.id))
  return (
    <div className="stack">
      <form className="stack" role="search" onSubmit={(event) => event.preventDefault()}>
        <SearchField id="food-q" label="搜索食材" placeholder="搜索食材…" />
      </form>
      <div className="lights" role="group" aria-label="红绿灯">
        {LIGHTS.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={route.light === item.id}
            onClick={() => go({ light: item.id }, 'push')}
          >
            {item.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p>没有符合的食材。换个词，或把红绿灯改成全部。</p> : null}
      <ul>
        {shown.map((food) => (
          <li key={food.id} className="cv">
            <div className="row">
              <button type="button" className="grow row-hit" onClick={() => onPick(food.id)}>
                <span className="clip">{food.name}</span>
                <span className="muted clip">
                  {food.category}
                  {customIds.has(food.id) ? '，我的' : ''}
                  {' '}
                  {food.servingHint}
                </span>
              </button>
              <StatusText status={food.ketoStatus} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FoodsScreen() {
  const { go } = useApp()
  return (
    <div className="stack">
      <header className="page-head">
        <h1>食材</h1>
        <CatalogSwitch />
      </header>
      <FoodList onPick={(id) => go({ screen: { kind: 'edit-food', id } }, 'push')} />
      <button type="button" onClick={() => go({ screen: { kind: 'edit-food', id: null } }, 'push')}>
        新建食材
      </button>
    </div>
  )
}

export function LogFoodScreen() {
  const { foods, route, go } = useApp()
  if (route.screen.kind !== 'log-food') return null
  if (!route.screen.foodId) {
    return (
      <div className="stack">
        <BackButton onClick={() => go({ tab: 'today', screen: { kind: 'main' }, q: '', light: '' }, 'push')} />
        <h1>记一笔食材</h1>
        <p className="muted">记到 {formatDay(route.date)}</p>
        <FoodList onPick={(id) => go({ screen: { kind: 'log-food', foodId: id } }, 'push')} />
      </div>
    )
  }
  const foodId = route.screen.foodId
  const food = foods.find((item) => item.id === foodId)
  if (!food) {
    return (
      <div className="stack">
        <BackButton onClick={() => go({ screen: { kind: 'log-food', foodId: null } }, 'push')} />
        <h1>找不到这种食材</h1>
      </div>
    )
  }
  return <FoodAmount food={food} />
}

function FoodAmount({ food }: { food: Food }) {
  const { route, go, update, notify } = useApp()
  const [grams, setGrams] = useState('100')
  const [error, setError] = useState('')
  const gramsRef = useRef<HTMLInputElement>(null)
  const amount = readNumber(grams)
  const profile = amount !== null && amount > 0 ? profileForGrams(food, amount) : null

  function save(event: FormEvent) {
    event.preventDefault()
    if (amount === null || amount <= 0) {
      setError('克重要大于 0。')
      gramsRef.current?.focus()
      return
    }
    const entry = entryFromFood({ id: newId(), date: route.date, food, grams: amount })
    update((current) => ({ ...current, entries: [...current.entries, entry] }))
    notify(`已记到${formatDay(route.date)}`)
    go({ tab: 'today', screen: { kind: 'main' }, q: '', light: '' }, 'push')
  }

  return (
    <form className="stack" onSubmit={save}>
      <BackButton onClick={() => go({ screen: { kind: 'log-food', foodId: null } }, 'push')} />
      <h1 className="wrap">{food.name}</h1>
      <p>
        <StatusText status={food.ketoStatus} />
      </p>
      <p className="muted">{food.servingHint}</p>
      <p className="wrap">{food.ketoNote}</p>
      <Field id="grams" label="克重">
        <input
          ref={gramsRef}
          id="grams"
          name="grams"
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          autoComplete="off"
          value={grams}
          onChange={(event) => setGrams(event.target.value)}
        />
      </Field>
      {error ? (
        <p className="error" id="grams-error">
          {error}
        </p>
      ) : null}
      <h2>这次的营养</h2>
      {profile ? <ProfileList profile={profile} /> : <p className="muted">填好克重后显示。</p>}
      <button type="submit" className="primary wide">
        记到{formatDay(route.date)}
      </button>
    </form>
  )
}

type FoodDraft = {
  name: string
  category: string
  fat: string
  protein: string
  totalCarbs: string
  fiber: string
  servingHint: string
  ketoStatus: KetoStatus
  ketoNote: string
}

function emptyFoodDraft(): FoodDraft {
  return {
    name: '',
    category: '肉类',
    fat: '0',
    protein: '0',
    totalCarbs: '0',
    fiber: '0',
    servingHint: '',
    ketoStatus: 'green',
    ketoNote: '',
  }
}

function draftFromFood(food: Food): FoodDraft {
  return {
    name: food.name,
    category: food.category,
    fat: String(food.per100g.fat),
    protein: String(food.per100g.protein),
    totalCarbs: String(food.per100g.totalCarbs),
    fiber: String(food.per100g.fiber),
    servingHint: food.servingHint,
    ketoStatus: food.ketoStatus,
    ketoNote: food.ketoNote,
  }
}

export function FoodEditScreen({ id }: { id: string | null }) {
  const { foods, state, go, update, notify } = useApp()
  const builtin = id ? FOODS.some((food) => food.id === id) : false
  const existing = id ? state.customFoods.find((food) => food.id === id) : undefined
  const [draft, setDraft] = useState<FoodDraft>(() => (existing ? draftFromFood(existing) : emptyFoodDraft()))
  const [initial] = useState(() => JSON.stringify(draft))
  const [error, setError] = useState('')
  const [leave, setLeave] = useState(false)
  const [armed, setArmed] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const dirty = JSON.stringify(draft) !== initial
  useBeforeUnload(dirty)

  function back() {
    go({ screen: { kind: 'main' }, tab: 'recipes', segment: 'foods' }, 'push')
  }

  if (builtin) {
    const food = foods.find((item) => item.id === id)
    return (
      <div className="stack">
        <BackButton onClick={back} />
        <h1 className="wrap">{food?.name ?? '食材'}</h1>
        <p>内置食材不能改。要改数字，请新建一种自己的食材。</p>
        {food ? (
          <>
            <p>
              <StatusText status={food.ketoStatus} />
            </p>
            <p>{food.ketoNote}</p>
            <ProfileList profile={food.per100g} />
          </>
        ) : null}
      </div>
    )
  }

  if (id && !existing) {
    return (
      <div className="stack">
        <BackButton onClick={back} />
        <h1>找不到这种食材</h1>
      </div>
    )
  }

  function patch(partial: Partial<FoodDraft>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  function save() {
    const fat = readNumber(draft.fat)
    const protein = readNumber(draft.protein)
    const totalCarbs = readNumber(draft.totalCarbs)
    const fiber = readNumber(draft.fiber)
    const name = draft.name.trim()
    if (!name) {
      setError('先写名字。')
      nameRef.current?.focus()
      return false
    }
    if ([fat, protein, totalCarbs, fiber].some((value) => value === null || (value ?? 0) < 0)) {
      setError('每 100 克的四个数字都要大于或等于 0。')
      return false
    }
    if (!draft.servingHint.trim() || !draft.ketoNote.trim() || !draft.category.trim()) {
      setError('分类、手量和一句话说明都要填。')
      return false
    }
    const duplicate = foods.some((food) => food.name === name && food.id !== id)
    if (duplicate) {
      setError('已经有同名食材。换一个名字，导入食谱时才对得上。')
      nameRef.current?.focus()
      return false
    }
    const next: Food = {
      id: id ?? newId(),
      name,
      category: draft.category.trim(),
      per100g: { fat: fat ?? 0, protein: protein ?? 0, totalCarbs: totalCarbs ?? 0, fiber: fiber ?? 0 },
      servingHint: draft.servingHint.trim(),
      ketoStatus: draft.ketoStatus,
      ketoNote: draft.ketoNote.trim(),
    }
    update((current) => ({
      ...current,
      customFoods: id
        ? current.customFoods.map((food) => (food.id === id ? next : food))
        : [...current.customFoods, next],
    }))
    notify(id ? '已保存食材' : '已新建食材')
    return true
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (save()) back()
  }

  const numbers = [draft.fat, draft.protein, draft.totalCarbs, draft.fiber].map(readNumber)
  const preview =
    numbers.every((value) => value !== null && value >= 0)
      ? {
          fat: numbers[0] ?? 0,
          protein: numbers[1] ?? 0,
          totalCarbs: numbers[2] ?? 0,
          fiber: numbers[3] ?? 0,
        }
      : null

  return (
    <form className="stack" onSubmit={onSubmit}>
      <BackButton
        onClick={() => {
          if (dirty) setLeave(true)
          else back()
        }}
      />
      {leave ? (
        <LeaveChoice
          onSave={() => {
            if (save()) back()
            else setLeave(false)
          }}
          onDiscard={back}
          onStay={() => setLeave(false)}
        />
      ) : null}
      <h1>{id ? '修改食材' : '新建食材'}</h1>
      <Field id="food-name" label="名字">
        <input
          ref={nameRef}
          id="food-name"
          name="food-name"
          autoComplete="off"
          spellCheck={false}
          value={draft.name}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </Field>
      <Field id="food-category" label="分类">
        <input
          id="food-category"
          name="food-category"
          autoComplete="off"
          list="food-categories"
          value={draft.category}
          onChange={(event) => patch({ category: event.target.value })}
        />
        <datalist id="food-categories">
          {['肉类', '水产', '蛋奶', '蔬菜', '油脂', '调味', '坚果', '饮品', '淀粉'].map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </Field>
      <Field id="food-fat" label="每 100 克脂肪（g）">
        <input id="food-fat" name="food-fat" type="number" inputMode="decimal" step="any" min="0" autoComplete="off" value={draft.fat} onChange={(event) => patch({ fat: event.target.value })} />
      </Field>
      <Field id="food-protein" label="每 100 克蛋白质（g）">
        <input id="food-protein" name="food-protein" type="number" inputMode="decimal" step="any" min="0" autoComplete="off" value={draft.protein} onChange={(event) => patch({ protein: event.target.value })} />
      </Field>
      <Field id="food-carbs" label="每 100 克总碳水（g）">
        <input id="food-carbs" name="food-carbs" type="number" inputMode="decimal" step="any" min="0" autoComplete="off" value={draft.totalCarbs} onChange={(event) => patch({ totalCarbs: event.target.value })} />
      </Field>
      <Field id="food-fiber" label="每 100 克纤维（g）">
        <input id="food-fiber" name="food-fiber" type="number" inputMode="decimal" step="any" min="0" autoComplete="off" value={draft.fiber} onChange={(event) => patch({ fiber: event.target.value })} />
      </Field>
      <Field id="food-hint" label="手量">
        <input id="food-hint" name="food-hint" autoComplete="off" placeholder="例如 一掌心约100g…" value={draft.servingHint} onChange={(event) => patch({ servingHint: event.target.value })} />
      </Field>
      <Field id="food-status" label="红绿灯">
        <select
          id="food-status"
          name="food-status"
          value={draft.ketoStatus}
          onChange={(event) => patch({ ketoStatus: event.target.value as KetoStatus })}
        >
          {(Object.keys(STATUS_LABEL) as KetoStatus[]).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABEL[status]}
            </option>
          ))}
        </select>
      </Field>
      <Field id="food-note" label="一句话">
        <textarea id="food-note" name="food-note" autoComplete="off" value={draft.ketoNote} onChange={(event) => patch({ ketoNote: event.target.value })} />
      </Field>
      {error ? <p className="error">{error}</p> : null}
      <h2>每 100 克</h2>
      {preview ? <ProfileList profile={preview} /> : <p className="muted">数字填完整后显示。</p>}
      <button type="submit" className="primary wide">
        保存食材
      </button>
      {id ? (
        armed ? (
          <div className="banner">
            <p>删掉后，用到它的食谱会缺配料。已经记下的饮食不会变。</p>
            <div className="actions">
              <button
                type="button"
                onClick={() => {
                  update((current) => ({
                    ...current,
                    customFoods: current.customFoods.filter((food) => food.id !== id),
                  }))
                  notify('已删除食材')
                  back()
                }}
              >
                确认删除
              </button>
              <button type="button" onClick={() => setArmed(false)}>
                取消
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setArmed(true)}>
            删除食材
          </button>
        )
      ) : null}
    </form>
  )
}
