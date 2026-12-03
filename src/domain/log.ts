import type { Food, FoodLogEntry, MealPreset, NutrientProfile, Recipe } from './types.ts'
import { format1, scaleProfile, sumProfiles } from './nutrients.ts'
import { perServing } from './recipes.ts'

export type FoodShare = {
  readonly name: string
  readonly grams: number
  readonly share: number
}

export function foodShares(
  entries: readonly { readonly name: string; readonly nutrients: NutrientProfile }[],
  gramsOf: (profile: NutrientProfile) => number,
): FoodShare[] {
  const gramsByName = new Map<string, number>()
  for (const entry of entries) {
    const grams = gramsOf(entry.nutrients)
    if (!(grams > 0)) continue
    gramsByName.set(entry.name, (gramsByName.get(entry.name) ?? 0) + grams)
  }
  let total = 0
  for (const grams of gramsByName.values()) total += grams
  if (!(total > 0)) return []
  return [...gramsByName.entries()]
    .map(([name, grams]) => ({ name, grams, share: grams / total }))
    .sort((a, b) => b.grams - a.grams || a.name.localeCompare(b.name, 'zh'))
}

export function amountLabel(quantity: number, unit: FoodLogEntry['unit']): string {
  if (unit === 'g') return `${format1(quantity)} g`
  return `${format1(quantity)} 份`
}

export function profileForGrams(food: Food, grams: number): NutrientProfile {
  return scaleProfile(food.per100g, grams / 100)
}

export function entryFromFood(input: {
  readonly id: string
  readonly date: string
  readonly food: Food
  readonly grams: number
}): FoodLogEntry {
  const baseNutrients = scaleProfile(input.food.per100g, 1 / 100)
  return {
    id: input.id,
    date: input.date,
    name: input.food.name,
    quantity: input.grams,
    unit: 'g',
    amountLabel: amountLabel(input.grams, 'g'),
    baseNutrients,
    nutrients: scaleProfile(baseNutrients, input.grams),
    source: 'food',
    sourceId: input.food.id,
  }
}

export function entryFromRecipe(input: {
  readonly id: string
  readonly date: string
  readonly recipe: Recipe
  readonly foods: readonly Food[]
  readonly servings: number
}): FoodLogEntry | null {
  const baseNutrients = perServing(input.recipe, input.foods)
  if (!baseNutrients) return null
  return {
    id: input.id,
    date: input.date,
    name: input.recipe.name,
    quantity: input.servings,
    unit: 'serving',
    amountLabel: amountLabel(input.servings, 'serving'),
    baseNutrients,
    nutrients: scaleProfile(baseNutrients, input.servings),
    source: 'recipe',
    sourceId: input.recipe.id,
  }
}

export function rescaleEntry(entry: FoodLogEntry, quantity: number): FoodLogEntry {
  return {
    ...entry,
    quantity,
    nutrients: scaleProfile(entry.baseNutrients, quantity),
    amountLabel: amountLabel(quantity, entry.unit),
  }
}

export function entriesOn(entries: readonly FoodLogEntry[], date: string): FoodLogEntry[] {
  return entries.filter((entry) => entry.date === date)
}

export function sumEntries(entries: readonly FoodLogEntry[]): NutrientProfile {
  return sumProfiles(entries.map((entry) => entry.nutrients))
}

export function presetFromEntries(id: string, name: string, entries: readonly FoodLogEntry[]): MealPreset {
  return {
    id,
    name,
    items: entries.map((entry) => ({
      name: entry.name,
      quantity: entry.quantity,
      unit: entry.unit,
      amountLabel: entry.amountLabel,
      baseNutrients: entry.baseNutrients,
      nutrients: entry.nutrients,
      source: entry.source,
      sourceId: entry.sourceId,
    })),
  }
}

export function entriesFromPreset(preset: MealPreset, date: string, ids: readonly string[]): FoodLogEntry[] {
  return preset.items.map((item, index) => ({
    id: ids[index] ?? `${preset.id}-${index}`,
    date,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    amountLabel: item.amountLabel,
    baseNutrients: item.baseNutrients,
    nutrients: item.nutrients,
    source: item.source,
    sourceId: item.sourceId,
  }))
}
