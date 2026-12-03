import type {
  DailyElectrolytes,
  DailyWater,
  DailyWeight,
  DayLog,
  DietPolicy,
  ElectrolyteShortcut,
  Food,
  FoodLogEntry,
  KetoState,
  MealPreset,
  NutrientProfile,
  Recipe,
  Sensation,
} from './types.ts'
import { STRICT_POLICY } from './policy.ts'

export function defaultShortcuts(): readonly ElectrolyteShortcut[] {
  return [
    { id: 'sc-salt-water', label: '+淡盐水1杯', sodiumMg: 800, potassiumMg: 0, magnesiumMg: 0 },
    { id: 'sc-low-sodium', label: '+低钠盐1g', sodiumMg: 250, potassiumMg: 150, magnesiumMg: 0 },
    { id: 'sc-magnesium', label: '+镁补剂1粒', sodiumMg: 0, potassiumMg: 0, magnesiumMg: 200 },
  ]
}

export function emptyState(): KetoState {
  return {
    version: 1,
    policy: STRICT_POLICY,
    customFoods: [],
    customRecipes: [],
    entries: [],
    presets: [],
    weights: [],
    water: [],
    electrolytes: [],
    shortcuts: defaultShortcuts(),
    dayLogs: [],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isProfile(value: unknown): value is NutrientProfile {
  if (!isRecord(value)) return false
  return isNum(value.fat) && isNum(value.protein) && isNum(value.totalCarbs) && isNum(value.fiber)
}

function matchesStrict(value: { netCarbLimit: number; fatRatio: number; proteinRatio: number; carbRatio: number }): boolean {
  return (
    value.netCarbLimit === STRICT_POLICY.netCarbLimit &&
    value.fatRatio === STRICT_POLICY.fatRatio &&
    value.proteinRatio === STRICT_POLICY.proteinRatio &&
    value.carbRatio === STRICT_POLICY.carbRatio
  )
}

function policyFrom(value: unknown): DietPolicy | null {
  if (!isRecord(value)) return null
  if (!isNum(value.netCarbLimit) || !isNum(value.fatRatio) || !isNum(value.proteinRatio) || !isNum(value.carbRatio)) {
    return null
  }
  const ratios = {
    netCarbLimit: value.netCarbLimit,
    fatRatio: value.fatRatio,
    proteinRatio: value.proteinRatio,
    carbRatio: value.carbRatio,
  }
  const greenRaw = value.greenMax
  const yellowRaw = value.yellowMax
  const hasThresholds = isNum(greenRaw) && isNum(yellowRaw) && greenRaw <= yellowRaw
  if (matchesStrict(ratios) && (!hasThresholds || (greenRaw === 5 && yellowRaw === 15))) return STRICT_POLICY
  const id = typeof value.id === 'string' && value.id ? value.id : 'custom'
  const name = typeof value.name === 'string' && value.name ? value.name : '自定义'
  return {
    id,
    name,
    ...ratios,
    greenMax: hasThresholds ? greenRaw : STRICT_POLICY.greenMax,
    yellowMax: hasThresholds ? yellowRaw : STRICT_POLICY.yellowMax,
  }
}

function foodFrom(value: unknown): Food | null {
  if (!isRecord(value)) return null
  const note = typeof value.note === 'string' ? value.note : typeof value.ketoNote === 'string' ? value.ketoNote : null
  if (
    note === null ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.category !== 'string' ||
    !isProfile(value.per100g) ||
    typeof value.servingHint !== 'string'
  ) {
    return null
  }
  return {
    id: value.id,
    name: value.name,
    category: value.category,
    per100g: value.per100g,
    servingHint: value.servingHint,
    note,
  }
}

function isRecipe(value: unknown): value is Recipe {
  if (!isRecord(value) || !Array.isArray(value.ingredients) || !Array.isArray(value.steps)) return false
  const mealOk =
    value.meal === 'breakfast' ||
    value.meal === 'lunch' ||
    value.meal === 'dinner' ||
    value.meal === 'soup' ||
    value.meal === 'drink' ||
    value.meal === 'snack'
  if (!mealOk || typeof value.id !== 'string' || typeof value.name !== 'string') return false
  if (!isNum(value.minutes) || !isNum(value.servings) || typeof value.tips !== 'string') return false
  if (!value.steps.every((step) => typeof step === 'string')) return false
  return value.ingredients.every((item) => {
    if (!isRecord(item)) return false
    return typeof item.foodId === 'string' && isNum(item.grams)
  })
}

function isEntry(value: unknown): value is FoodLogEntry {
  if (!isRecord(value)) return false
  const unitOk = value.unit === 'g' || value.unit === 'serving'
  const sourceOk = value.source === 'food' || value.source === 'recipe' || value.source === 'preset'
  const sourceIdOk = value.sourceId === null || typeof value.sourceId === 'string'
  return (
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    typeof value.name === 'string' &&
    isNum(value.quantity) &&
    unitOk &&
    typeof value.amountLabel === 'string' &&
    isProfile(value.baseNutrients) &&
    isProfile(value.nutrients) &&
    sourceOk &&
    sourceIdOk
  )
}

function isPreset(value: unknown): value is MealPreset {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return false
  if (!Array.isArray(value.items)) return false
  return value.items.every((item) => {
    if (!isRecord(item)) return false
    const unitOk = item.unit === 'g' || item.unit === 'serving'
    const sourceOk = item.source === 'food' || item.source === 'recipe' || item.source === 'preset'
    const sourceIdOk = item.sourceId === null || typeof item.sourceId === 'string'
    return (
      typeof item.name === 'string' &&
      isNum(item.quantity) &&
      unitOk &&
      typeof item.amountLabel === 'string' &&
      isProfile(item.baseNutrients) &&
      isProfile(item.nutrients) &&
      sourceOk &&
      sourceIdOk
    )
  })
}

function isWeight(value: unknown): value is DailyWeight {
  return isRecord(value) && typeof value.date === 'string' && isNum(value.kg)
}

function isWater(value: unknown): value is DailyWater {
  return isRecord(value) && typeof value.date === 'string' && isNum(value.ml)
}

function isElectrolytes(value: unknown): value is DailyElectrolytes {
  return (
    isRecord(value) &&
    typeof value.date === 'string' &&
    isNum(value.sodiumMg) &&
    isNum(value.potassiumMg) &&
    isNum(value.magnesiumMg)
  )
}

function isShortcut(value: unknown): value is ElectrolyteShortcut {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    isNum(value.sodiumMg) &&
    isNum(value.potassiumMg) &&
    isNum(value.magnesiumMg)
  )
}

function sensationFrom(value: unknown): Sensation | undefined | null {
  if (value === undefined) return undefined
  if (!isRecord(value) || !Array.isArray(value.tags) || !value.tags.every((tag) => typeof tag === 'string')) return null
  if (value.note !== undefined && typeof value.note !== 'string') return null
  const note = typeof value.note === 'string' && value.note.trim() ? value.note : undefined
  return { tags: value.tags, note }
}

function dayLogFrom(value: unknown): DayLog | null {
  if (!isRecord(value) || typeof value.date !== 'string') return null
  let policySnapshot: DietPolicy | undefined
  if (value.policySnapshot !== undefined) {
    const parsed = policyFrom(value.policySnapshot)
    if (!parsed) return null
    policySnapshot = parsed
  }
  const sensation = sensationFrom(value.sensation)
  if (sensation === null) return null
  return { date: value.date, policySnapshot, sensation }
}

export function normalizeState(value: unknown): KetoState | null {
  if (!isRecord(value) || value.version !== 1) return null
  const policy = policyFrom(value.policy)
  if (!policy) return null
  if (!Array.isArray(value.customFoods) || !Array.isArray(value.customRecipes)) return null
  if (!Array.isArray(value.entries) || !Array.isArray(value.presets)) return null
  if (!Array.isArray(value.weights) || !Array.isArray(value.water)) return null
  if (!Array.isArray(value.electrolytes) || !Array.isArray(value.shortcuts)) return null
  const customFoods: Food[] = []
  for (const item of value.customFoods) {
    const food = foodFrom(item)
    if (!food) return null
    customFoods.push(food)
  }
  if (!value.customRecipes.every(isRecipe)) return null
  if (!value.entries.every(isEntry)) return null
  if (!value.presets.every(isPreset)) return null
  if (!value.weights.every(isWeight)) return null
  if (!value.water.every(isWater)) return null
  if (!value.electrolytes.every(isElectrolytes)) return null
  if (!value.shortcuts.every(isShortcut)) return null
  const dayLogs: DayLog[] = []
  if (value.dayLogs !== undefined) {
    if (!Array.isArray(value.dayLogs)) return null
    for (const item of value.dayLogs) {
      const day = dayLogFrom(item)
      if (!day) return null
      dayLogs.push(day)
    }
  }
  return {
    version: 1,
    policy,
    customFoods,
    customRecipes: value.customRecipes,
    entries: value.entries,
    presets: value.presets,
    weights: value.weights,
    water: value.water,
    electrolytes: value.electrolytes,
    shortcuts: value.shortcuts,
    dayLogs,
  }
}

export function isKetoState(value: unknown): value is KetoState {
  return normalizeState(value) !== null
}
