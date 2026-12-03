import type {
  DailyElectrolytes,
  DailyWater,
  DailyWeight,
  ElectrolyteShortcut,
  Food,
  FoodLogEntry,
  KetoPolicy,
  KetoState,
  MealPreset,
  NutrientProfile,
  Recipe,
} from './types.ts'
import { DEFAULT_POLICY } from './policy.ts'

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
    policy: DEFAULT_POLICY,
    customFoods: [],
    customRecipes: [],
    entries: [],
    presets: [],
    weights: [],
    water: [],
    electrolytes: [],
    shortcuts: defaultShortcuts(),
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

function isPolicy(value: unknown): value is KetoPolicy {
  if (!isRecord(value)) return false
  return (
    isNum(value.netCarbLimit) &&
    isNum(value.fatRatio) &&
    isNum(value.proteinRatio) &&
    isNum(value.carbRatio)
  )
}

function isFood(value: unknown): value is Food {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    isProfile(value.per100g) &&
    typeof value.servingHint === 'string' &&
    (value.ketoStatus === 'green' || value.ketoStatus === 'yellow' || value.ketoStatus === 'red') &&
    typeof value.ketoNote === 'string'
  )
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

export function isKetoState(value: unknown): value is KetoState {
  if (!isRecord(value) || value.version !== 1) return false
  if (!isPolicy(value.policy)) return false
  if (!Array.isArray(value.customFoods) || !value.customFoods.every(isFood)) return false
  if (!Array.isArray(value.customRecipes) || !value.customRecipes.every(isRecipe)) return false
  if (!Array.isArray(value.entries) || !value.entries.every(isEntry)) return false
  if (!Array.isArray(value.presets) || !value.presets.every(isPreset)) return false
  if (!Array.isArray(value.weights) || !value.weights.every(isWeight)) return false
  if (!Array.isArray(value.water) || !value.water.every(isWater)) return false
  if (!Array.isArray(value.electrolytes) || !value.electrolytes.every(isElectrolytes)) return false
  if (!Array.isArray(value.shortcuts) || !value.shortcuts.every(isShortcut)) return false
  return true
}
