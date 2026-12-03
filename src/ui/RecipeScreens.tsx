import { useRef, useState, type FormEvent } from 'react'
import { RECIPES } from '../data/recipes.ts'
import { policyForDay, withPolicySnapshot } from '../domain/days.ts'
import { entriesOn, entryFromRecipe, sumEntries } from '../domain/log.ts'
import { parseRecipeMarkdown, serializeRecipes, type MarkdownIssue } from '../domain/markdown.ts'
import { format1, macroCalories, netCarbs, scaleProfile } from '../domain/nutrients.ts'
import { dietFit, remainingNet } from '../domain/policy.ts'
import { filterRecipes, perServing } from '../domain/recipes.ts'
import type { MealSlot, Recipe, RecipeIngredient } from '../domain/types.ts'
import { useApp } from './context.tsx'
import { formatDay } from './format.ts'
import { newId } from './id.ts'
import { MEAL_LABEL, MEAL_ORDER } from './labels.ts'
import { readNumber } from './number.ts'
import { isMeal } from './route.ts'
import {
  BackButton,
  CatalogSwitch,
  Field,
  FitText,
  LeaveChoice,
  ProfileList,
  SearchField,
  onLink,
  useBeforeUnload,
} from './widgets.tsx'
import { hrefFor } from './route.ts'

export function RecipesScreen() {
  const { state, today, route, go, foods, recipes } = useApp()
  const dayNet = netCarbs(sumEntries(entriesOn(state.entries, route.date)))
  const dayPolicy = policyForDay(state.dayLogs, route.date, state.policy, today)
  const left = remainingNet(dayNet, dayPolicy)
  const customIds = new Set(state.customRecipes.map((recipe) => recipe.id))
  const shown = filterRecipes(recipes, {
    keyword: route.q,
    meal: route.meal || null,
    maxMinutes: route.quick ? 15 : null,
    remainingNet: route.budget ? left : null,
    foods,
  })

  return (
    <div className="stack">
      <header className="page-head">
        <h1>食谱</h1>
        <CatalogSwitch />
        <p className="muted">吃进去会记到 {formatDay(route.date)}</p>
      </header>
      <form className="stack" role="search" onSubmit={(event) => event.preventDefault()}>
        <SearchField id="recipe-q" label="搜索" placeholder="搜索食谱或食材…" />
        <Field id="recipe-meal" label="餐次">
          <select
            id="recipe-meal"
            name="meal"
            value={route.meal}
            onChange={(event) => go({ meal: isMeal(event.target.value) ? event.target.value : '' }, 'push')}
          >
            <option value="">全部</option>
            {MEAL_ORDER.map((meal) => (
              <option key={meal} value={meal}>
                {MEAL_LABEL[meal]}
              </option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input
            type="checkbox"
            name="quick"
            checked={route.quick}
            onChange={(event) => go({ quick: event.target.checked }, 'push')}
          />
          <span>15 分钟以内</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="budget"
            checked={route.budget}
            onChange={(event) => go({ budget: event.target.checked }, 'push')}
          />
          <span>
            匹配今日剩余额度（{left >= 0 ? `还剩 ${format1(left)} g` : `已超出 ${format1(-left)} g`}）
          </span>
        </label>
      </form>
      {shown.length === 0 ? (
        <p>{route.budget ? '没有食谱落在剩余额度里。' : '没有食谱符合这些条件。'}</p>
      ) : null}
      <ul className="sheet">
        {shown.map((recipe) => {
          const profile = perServing(recipe, foods)
          const href = hrefFor({ ...route, screen: { kind: 'recipe', id: recipe.id } })
          return (
            <li key={recipe.id} className="cv">
              <div className="row">
                <a
                  className="grow row-hit"
                  href={href}
                  onClick={onLink(() => go({ screen: { kind: 'recipe', id: recipe.id } }, 'push'))}
                >
                  <span className="clip">{recipe.name}</span>
                  <span className="muted">
                    {MEAL_LABEL[recipe.meal]} {recipe.minutes} 分钟
                    {profile ? ` 净碳 ${format1(netCarbs(profile))} g` : ''}
                  </span>
                </a>
                {profile ? <FitText fit={dietFit(profile, state.policy)} /> : null}
              </div>
              {customIds.has(recipe.id) ? (
                <a
                  className="touch-link"
                  href={hrefFor({ ...route, screen: { kind: 'edit-recipe', id: recipe.id } })}
                  onClick={onLink(() => go({ screen: { kind: 'edit-recipe', id: recipe.id } }, 'push'))}
                >
                  修改
                </a>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="actions">
        <button type="button" onClick={() => go({ screen: { kind: 'edit-recipe', id: null } }, 'push')}>
          新建食谱
        </button>
        <button type="button" onClick={() => go({ screen: { kind: 'markdown' } }, 'push')}>
          导入导出 Markdown
        </button>
      </div>
    </div>
  )
}

export function RecipeDetailScreen({ id }: { id: string }) {
  const { recipes, foods, today, route, go, update, notify, state } = useApp()
  const recipe = recipes.find((item) => item.id === id)
  const [picked, setPicked] = useState(1)
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')
  if (!recipe) {
    return (
      <div className="stack">
        <BackButton onClick={() => go({ screen: { kind: 'main' } }, 'push')} />
        <h1>找不到这道食谱</h1>
      </div>
    )
  }
  const profile = perServing(recipe, foods)
  const customRecipe = state.customRecipes.some((item) => item.id === recipe.id)
  const servings = custom.trim() === '' ? picked : readNumber(custom)
  const eaten = profile && servings !== null && servings > 0 ? scaleProfile(profile, servings) : null

  function log() {
    if (!recipe || servings === null || servings <= 0) {
      setError('份数要大于 0。')
      return
    }
    const entry = entryFromRecipe({ id: newId(), date: route.date, recipe, foods, servings })
    if (!entry) {
      setError('配料对不上食材，不能记。')
      return
    }
    update((current) => withPolicySnapshot({ ...current, entries: [...current.entries, entry] }, route.date, today))
    notify(`已记到${formatDay(route.date)}`)
    go({ tab: 'today', screen: { kind: 'main' } }, 'push')
  }

  return (
    <article className="stack">
      <BackButton onClick={() => go({ screen: { kind: 'main' } }, 'push')} />
      <h1 className="wrap">{recipe.name}</h1>
      <p className="muted">
        {MEAL_LABEL[recipe.meal]} {recipe.minutes} 分钟 {format1(recipe.servings)} 份
      </p>
      <section>
        <h2>每份</h2>
        {profile ? (
          <>
            <ProfileList profile={profile} />
            <p>
              适配 <FitText fit={dietFit(profile, state.policy)} />
            </p>
          </>
        ) : (
          <p>配料不齐，算不出营养。</p>
        )}
        {eaten && servings !== null && servings !== 1 ? (
          <>
            <h2>这次</h2>
            <ProfileList profile={eaten} />
          </>
        ) : null}
      </section>
      {customRecipe ? (
        <button type="button" onClick={() => go({ screen: { kind: 'edit-recipe', id: recipe.id } }, 'push')}>
          修改这道食谱
        </button>
      ) : null}
      <section>
        <h2>配料</h2>
        <ul>
          {recipe.ingredients.map((ingredient, index) => {
            const food = foods.find((item) => item.id === ingredient.foodId)
            return (
              <li key={`${ingredient.foodId}-${index}`} className="row">
                <span className="grow wrap">{food?.name ?? '食材已删除'}</span>
                <span className="num">{format1(ingredient.grams)} g</span>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="section">
        <h2>做法</h2>
        {recipe.steps.length === 0 ? <p className="muted">没有写步骤。</p> : null}
        <ol className="steps">
          {recipe.steps.map((step, index) => (
            <li key={`${index}-${step}`} className="wrap">
              {step}
            </li>
          ))}
        </ol>
      </section>
      {recipe.tips ? (
        <section className="section">
          <h2>避坑</h2>
          <p className="wrap">{recipe.tips}</p>
        </section>
      ) : null}
      <div className="dock">
        <div className="dock-inner">
          <fieldset className="stack">
            <legend>吃了几份</legend>
            <div className="choices">
              {[0.5, 1, 1.5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={custom.trim() === '' && picked === value}
                  onClick={() => {
                    setPicked(value)
                    setCustom('')
                    setError('')
                  }}
                >
                  {format1(value)}
                </button>
              ))}
            </div>
            <input
              id="custom-servings"
              name="servings"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              autoComplete="off"
              aria-label="自定义份数"
              placeholder="自定义份数"
              value={custom}
              onChange={(event) => {
                setCustom(event.target.value)
                setError('')
              }}
            />
          </fieldset>
          {error ? <p className="error">{error}</p> : null}
          <button type="button" className="primary wide" onClick={log} disabled={!profile}>
            我吃了这道菜
          </button>
          <p className="muted">记到 {formatDay(route.date)}</p>
        </div>
      </div>
    </article>
  )
}

type IngredientDraft = { key: string; foodId: string; grams: string }

type RecipeDraft = {
  name: string
  meal: MealSlot
  minutes: string
  servings: string
  ingredients: IngredientDraft[]
  steps: string
  tips: string
}

function emptyDraft(): RecipeDraft {
  return { name: '', meal: 'dinner', minutes: '15', servings: '1', ingredients: [], steps: '', tips: '' }
}

function draftFromRecipe(recipe: Recipe): RecipeDraft {
  return {
    name: recipe.name,
    meal: recipe.meal,
    minutes: String(recipe.minutes),
    servings: String(recipe.servings),
    ingredients: recipe.ingredients.map((item, index) => ({
      key: `${item.foodId}-${index}`,
      foodId: item.foodId,
      grams: String(item.grams),
    })),
    steps: recipe.steps.join('\n'),
    tips: recipe.tips,
  }
}

export function RecipeEditScreen({ id }: { id: string | null }) {
  const { state, foods, go, update, notify } = useApp()
  const existing = id ? state.customRecipes.find((recipe) => recipe.id === id) ?? null : null
  const [draft, setDraft] = useState<RecipeDraft>(() => (existing ? draftFromRecipe(existing) : emptyDraft()))
  const [initial] = useState(() => JSON.stringify(existing ? draftFromRecipe(existing) : emptyDraft()))
  const [error, setError] = useState('')
  const [leave, setLeave] = useState(false)
  const [armed, setArmed] = useState(false)
  const [foodQuery, setFoodQuery] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const dirty = JSON.stringify(draft) !== initial
  useBeforeUnload(dirty)

  function back() {
    if (id && existing) go({ screen: { kind: 'recipe', id } }, 'push')
    else go({ tab: 'recipes', segment: 'recipes', screen: { kind: 'main' } }, 'push')
  }

  if (id && !existing) {
    return (
      <div className="stack">
        <BackButton onClick={() => go({ screen: { kind: 'main' }, tab: 'recipes' }, 'push')} />
        <h1>这道食谱不能改</h1>
        <p>只有自己建的食谱能改。内置食谱可以直接记一笔。</p>
      </div>
    )
  }

  function save(): boolean {
    const name = draft.name.trim()
    const minutes = readNumber(draft.minutes)
    const servings = readNumber(draft.servings)
    if (!name) {
      setError('先写菜名。')
      nameRef.current?.focus()
      return false
    }
    if (minutes === null || minutes < 0) {
      setError('耗时要大于或等于 0。')
      return false
    }
    if (servings === null || servings <= 0) {
      setError('份数要大于 0。')
      return false
    }
    const ingredients: RecipeIngredient[] = []
    for (const item of draft.ingredients) {
      const grams = readNumber(item.grams)
      if (!item.foodId || grams === null || grams <= 0) {
        setError('每样配料都要选食材，并且克重大于 0。')
        return false
      }
      ingredients.push({ foodId: item.foodId, grams })
    }
    if (ingredients.length === 0) {
      setError('至少加一种配料。')
      return false
    }
    const steps = draft.steps
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean)
    const next: Recipe = {
      id: id ?? newId(),
      name,
      meal: draft.meal,
      minutes,
      servings,
      ingredients,
      steps,
      tips: draft.tips.trim(),
    }
    update((current) => ({
      ...current,
      customRecipes: id
        ? current.customRecipes.map((recipe) => (recipe.id === id ? next : recipe))
        : [...current.customRecipes, next],
    }))
    notify(id ? '已保存食谱' : '已新建食谱')
    return true
  }

  const liveIngredients = draft.ingredients.flatMap((item) => {
    const grams = readNumber(item.grams)
    if (!item.foodId || grams === null || grams <= 0) return []
    return [{ foodId: item.foodId, grams }]
  })
  const liveRecipe: Recipe = {
    id: 'draft',
    name: draft.name || '未命名',
    meal: draft.meal,
    minutes: readNumber(draft.minutes) ?? 0,
    servings: readNumber(draft.servings) || 1,
    ingredients: liveIngredients,
    steps: [],
    tips: '',
  }
  const live = liveIngredients.length > 0 ? perServing(liveRecipe, foods) : null
  const query = foodQuery.trim()
  const matches = query ? foods.filter((food) => food.name.includes(query)).slice(0, 30) : []

  return (
    <form
      className="stack"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        if (save()) back()
      }}
    >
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
      <h1>{id ? '修改食谱' : '新建食谱'}</h1>
      <Field id="recipe-name" label="菜名">
        <input
          ref={nameRef}
          id="recipe-name"
          name="recipe-name"
          autoComplete="off"
          spellCheck={false}
          value={draft.name}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
      </Field>
      <Field id="recipe-edit-meal" label="餐次">
        <select
          id="recipe-edit-meal"
          name="recipe-edit-meal"
          value={draft.meal}
          onChange={(event) => {
            if (!isMeal(event.target.value)) return
            setDraft({ ...draft, meal: event.target.value })
          }}
        >
          {MEAL_ORDER.map((meal) => (
            <option key={meal} value={meal}>
              {MEAL_LABEL[meal]}
            </option>
          ))}
        </select>
      </Field>
      <Field id="recipe-minutes" label="耗时（分钟）">
        <input
          id="recipe-minutes"
          name="recipe-minutes"
          type="number"
          inputMode="decimal"
          min="0"
          step="1"
          autoComplete="off"
          value={draft.minutes}
          onChange={(event) => setDraft({ ...draft, minutes: event.target.value })}
        />
      </Field>
      <Field id="recipe-servings" label="份数">
        <input
          id="recipe-servings"
          name="recipe-servings"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          autoComplete="off"
          value={draft.servings}
          onChange={(event) => setDraft({ ...draft, servings: event.target.value })}
        />
      </Field>
      <h2>配料</h2>
      <ul>
        {draft.ingredients.map((item) => {
          const food = foods.find((candidate) => candidate.id === item.foodId)
          return (
            <li key={item.key} className="entry stack">
              <p className="wrap">{food?.name ?? '食材已删除'}</p>
              <Field id={`grams-${item.key}`} label="克重">
                <input
                  id={`grams-${item.key}`}
                  name={`grams-${item.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  autoComplete="off"
                  value={item.grams}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      ingredients: draft.ingredients.map((row) =>
                        row.key === item.key ? { ...row, grams: event.target.value } : row,
                      ),
                    })
                  }
                />
              </Field>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, ingredients: draft.ingredients.filter((row) => row.key !== item.key) })
                }
              >
                去掉
              </button>
            </li>
          )
        })}
      </ul>
      <Field id="ingredient-q" label="加入食材">
        <input
          id="ingredient-q"
          name="ingredient-q"
          type="search"
          autoComplete="off"
          placeholder="搜索食材…"
          value={foodQuery}
          onChange={(event) => setFoodQuery(event.target.value)}
        />
      </Field>
      <ul>
        {matches.map((food) => (
          <li key={food.id} className="cv">
            <button
              type="button"
              className="wide"
              onClick={() => {
                setDraft({
                  ...draft,
                  ingredients: [...draft.ingredients, { key: newId(), foodId: food.id, grams: '100' }],
                })
                setFoodQuery('')
              }}
            >
              <span className="clip">{food.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <h2>每份，现在这样</h2>
      {live ? (
        <>
          <ProfileList profile={live} />
          <p>
            适配 <FitText fit={dietFit(live, state.policy)} />
            <span className="muted"> {format1(macroCalories(live))} kcal</span>
          </p>
        </>
      ) : (
        <p className="muted">加上配料后，这里会显示每份营养和适配。</p>
      )}
      <Field id="recipe-steps" label="做法，一步一行">
        <textarea
          id="recipe-steps"
          name="recipe-steps"
          autoComplete="off"
          value={draft.steps}
          onChange={(event) => setDraft({ ...draft, steps: event.target.value })}
        />
      </Field>
      <Field id="recipe-tips" label="避坑">
        <textarea
          id="recipe-tips"
          name="recipe-tips"
          autoComplete="off"
          value={draft.tips}
          onChange={(event) => setDraft({ ...draft, tips: event.target.value })}
        />
      </Field>
      {error ? <p className="error">{error}</p> : null}
      <button type="submit" className="primary wide">
        保存食谱
      </button>
      {id ? (
        armed ? (
          <div className="banner">
            <p>删掉这道食谱。已经记下的饮食不会变。</p>
            <div className="actions">
              <button
                type="button"
                onClick={() => {
                  update((current) => ({
                    ...current,
                    customRecipes: current.customRecipes.filter((recipe) => recipe.id !== id),
                  }))
                  notify('已删除食谱')
                  go({ tab: 'recipes', screen: { kind: 'main' } }, 'push')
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
            删除食谱
          </button>
        )
      ) : null}
    </form>
  )
}

export function MarkdownScreen() {
  const { state, foods, go, update, notify } = useApp()
  const [text, setText] = useState('')
  const [errors, setErrors] = useState<readonly MarkdownIssue[]>([])
  const [pending, setPending] = useState<readonly Recipe[] | null>(null)
  const [leave, setLeave] = useState(false)
  const dirty = text.trim().length > 0
  useBeforeUnload(dirty)

  function back() {
    go({ tab: 'recipes', screen: { kind: 'main' } }, 'push')
  }

  function fill(includeBuiltin: boolean) {
    const chosen = includeBuiltin ? [...RECIPES, ...state.customRecipes] : state.customRecipes
    if (chosen.length === 0) {
      setText('')
      notify('还没有自定义食谱。')
      return
    }
    setText(serializeRecipes(chosen, foods))
    setErrors([])
    setPending(null)
  }

  function download() {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '知觉食谱-食谱.md'
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function write(recipes: readonly Recipe[]) {
    update((current) => ({ ...current, customRecipes: [...current.customRecipes, ...recipes] }))
    notify(`已写入 ${recipes.length} 道食谱`)
    setPending(null)
    setErrors([])
    setText('')
  }

  function check() {
    const parsed = parseRecipeMarkdown(text, foods, () => newId())
    setErrors(parsed.errors)
    if (parsed.recipes.length === 0) {
      setPending(null)
      if (parsed.errors.length === 0) setErrors([{ line: 1, message: '没有解析出食谱。' }])
      return
    }
    if (parsed.errors.length === 0) {
      write([...parsed.recipes])
      return
    }
    setPending(parsed.recipes)
  }

  return (
    <div className="stack">
      <BackButton onClick={() => (dirty ? setLeave(true) : back())} />
      {leave ? (
        <div className="banner">
          <p>这段文字还没导入。离开会丢掉它。</p>
          <div className="actions">
            <button type="button" onClick={back}>
              离开
            </button>
            <button type="button" onClick={() => setLeave(false)}>
              留下
            </button>
          </div>
        </div>
      ) : null}
      <h1>食谱 Markdown</h1>
      <p className="muted">食材名要和食材库完全一致。对不上的名字会列出来，不会悄悄丢掉。</p>
      <pre className="muted wrap">{`# 蒜香煎五花肉
- 餐次: 正餐
- 耗时: 18 分钟
- 份数: 1
## 配料
- 五花肉 160g
## 做法
1. 冷锅下肉，煎到出油。
## 避坑
油太多就倒掉一些。`}</pre>
      <div className="actions">
        <button type="button" onClick={() => fill(false)}>
          填入自定义食谱
        </button>
        <button type="button" onClick={() => fill(true)}>
          填入全部食谱
        </button>
      </div>
      <Field id="recipe-md" label="Markdown">
        <textarea
          id="recipe-md"
          name="recipe-md"
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setPending(null)
          }}
        />
      </Field>
      {errors.length > 0 ? (
        <ul>
          {errors.map((issue) => (
            <li key={`${issue.line}-${issue.message}`} className="error">
              第 {issue.line} 行：{issue.message}
            </li>
          ))}
        </ul>
      ) : null}
      {pending ? (
        <div className="banner">
          <p>
            有 {pending.length} 道可以导入，{errors.length} 处错误。只写入没问题的？
          </p>
          <div className="actions">
            <button type="button" onClick={() => write(pending)}>
              写入没问题的
            </button>
            <button type="button" onClick={() => setPending(null)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
      <div className="actions">
        <button type="button" onClick={check}>
          检查并导入
        </button>
        <button type="button" onClick={download}>
          下载 Markdown
        </button>
      </div>
    </div>
  )
}
