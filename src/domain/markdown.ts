import type { Food, MealSlot, Recipe, RecipeIngredient } from './types.ts'

const MEAL_OUT: Record<MealSlot, string> = {
  breakfast: '早餐',
  lunch: '正餐',
  dinner: '晚餐',
  soup: '汤',
  drink: '饮品',
  snack: '加餐',
}

const MEAL_IN: Record<string, MealSlot> = {
  早餐: 'breakfast',
  午餐: 'lunch',
  正餐: 'lunch',
  晚餐: 'dinner',
  汤: 'soup',
  汤品: 'soup',
  饮品: 'drink',
  饮: 'drink',
  加餐: 'snack',
}

export type MarkdownIssue = {
  readonly line: number
  readonly message: string
}

export type MarkdownParse = {
  readonly recipes: readonly Recipe[]
  readonly errors: readonly MarkdownIssue[]
}

type Section = 'meta' | 'ingredients' | 'steps' | 'tips'

type Draft = {
  name: string
  line: number
  meal: MealSlot | null
  minutes: number | null
  servings: number | null
  ingredients: RecipeIngredient[]
  steps: string[]
  tips: string[]
  section: Section
  errors: MarkdownIssue[]
}

function formatGrams(grams: number): string {
  if (Number.isInteger(grams)) return String(grams)
  return String(grams)
}

export function serializeRecipes(recipes: readonly Recipe[], foods: readonly Food[]): string {
  return recipes.map((recipe) => serializeRecipe(recipe, foods)).join('\n\n')
}

function serializeRecipe(recipe: Recipe, foods: readonly Food[]): string {
  const ingredientLines = recipe.ingredients.map((ingredient) => {
    const food = foods.find((item) => item.id === ingredient.foodId)
    const name = food?.name ?? ingredient.foodId
    return `- ${name} ${formatGrams(ingredient.grams)}g`
  })
  const stepLines = recipe.steps.map((step, index) => `${index + 1}. ${step}`)
  return [
    `# ${recipe.name}`,
    `- 餐次: ${MEAL_OUT[recipe.meal]}`,
    `- 耗时: ${recipe.minutes} 分钟`,
    `- 份数: ${recipe.servings}`,
    '## 配料',
    ...ingredientLines,
    '## 做法',
    ...stepLines,
    '## 避坑',
    recipe.tips.trim(),
  ].join('\n')
}

function foodsNamed(foods: readonly Food[], name: string): Food[] {
  return foods.filter((food) => food.name === name)
}

function finish(
  draft: Draft | null,
  createId: () => string,
  recipes: Recipe[],
  errors: MarkdownIssue[],
): void {
  if (!draft) return
  errors.push(...draft.errors)
  const label = draft.name || '未命名食谱'
  if (!draft.meal) errors.push({ line: draft.line, message: `${label}：缺少餐次` })
  if (draft.minutes === null || draft.minutes < 0) {
    errors.push({ line: draft.line, message: `${label}：缺少耗时` })
  }
  if (draft.servings === null || !(draft.servings > 0)) {
    errors.push({ line: draft.line, message: `${label}：缺少份数` })
  }
  if (draft.ingredients.length === 0) errors.push({ line: draft.line, message: `${label}：缺少配料` })
  if (
    draft.errors.length > 0 ||
    !draft.meal ||
    draft.minutes === null ||
    draft.minutes < 0 ||
    draft.servings === null ||
    !(draft.servings > 0) ||
    draft.ingredients.length === 0
  ) {
    return
  }
  recipes.push({
    id: createId(),
    name: draft.name,
    meal: draft.meal,
    minutes: draft.minutes,
    servings: draft.servings,
    ingredients: draft.ingredients,
    steps: draft.steps,
    tips: draft.tips.join('\n').trim(),
  })
}

export function parseRecipeMarkdown(
  markdown: string,
  foods: readonly Food[],
  createId: () => string,
): MarkdownParse {
  const recipes: Recipe[] = []
  const errors: MarkdownIssue[] = []
  const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/)
  let draft: Draft | null = null
  let sawHeading = false

  const pushIngredient = (lineNo: number, name: string, grams: number) => {
    if (!draft) return
    const matches = foodsNamed(foods, name)
    if (matches.length === 0) {
      draft.errors.push({ line: lineNo, message: `找不到食材「${name}」` })
      return
    }
    if (matches.length > 1) {
      draft.errors.push({ line: lineNo, message: `食材「${name}」有多项，无法确定` })
      return
    }
    draft.ingredients.push({ foodId: matches[0].id, grams })
  }

  lines.forEach((raw, index) => {
    const lineNo = index + 1
    const line = raw.trim()
    if (!line) return
    if (line.startsWith('# ') || (line.startsWith('#') && !line.startsWith('##'))) {
      finish(draft, createId, recipes, errors)
      sawHeading = true
      draft = {
        name: line.replace(/^#\s*/, '').trim(),
        line: lineNo,
        meal: null,
        minutes: null,
        servings: null,
        ingredients: [],
        steps: [],
        tips: [],
        section: 'meta',
        errors: [],
      }
      return
    }
    if (!draft) return
    if (/^##\s*配料/.test(line)) {
      draft.section = 'ingredients'
      return
    }
    if (/^##\s*做法/.test(line)) {
      draft.section = 'steps'
      return
    }
    if (/^##\s*避坑/.test(line)) {
      draft.section = 'tips'
      return
    }
    if (draft.section === 'meta') {
      const meta = line.match(/^[-*]\s*(餐次|耗时|份数)\s*[:：]\s*(.+)$/)
      if (!meta) return
      const kind = meta[1]
      const text = meta[2].trim()
      if (kind === '餐次') {
        const meal = MEAL_IN[text]
        if (!meal) draft.errors.push({ line: lineNo, message: `餐次「${text}」不认识` })
        else draft.meal = meal
        return
      }
      if (kind === '耗时') {
        const minutes = Number(text.replace(/分钟/g, '').trim())
        if (!Number.isFinite(minutes)) draft.errors.push({ line: lineNo, message: `耗时「${text}」不是数字` })
        else draft.minutes = minutes
        return
      }
      const servings = Number(text.replace(/份/g, '').trim())
      if (!Number.isFinite(servings)) draft.errors.push({ line: lineNo, message: `份数「${text}」不是数字` })
      else draft.servings = servings
      return
    }
    if (draft.section === 'ingredients') {
      const match = line.match(/^[-*]\s*(.+?)\s+(\d+(?:\.\d+)?)\s*g$/i)
      if (!match) {
        draft.errors.push({ line: lineNo, message: `配料格式无法识别：${line}` })
        return
      }
      pushIngredient(lineNo, match[1].trim(), Number(match[2]))
      return
    }
    if (draft.section === 'steps') {
      const step = line.match(/^(?:\d+[.、)]\s*|[-*]\s*)(.+)$/)
      draft.steps.push((step?.[1] ?? line).trim())
      return
    }
    draft.tips.push(line)
  })

  finish(draft, createId, recipes, errors)
  if (!sawHeading) errors.push({ line: 1, message: '没有找到食谱标题。标题要以 # 开头。' })
  return { recipes, errors }
}
