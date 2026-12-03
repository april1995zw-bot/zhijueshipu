import type { Food, MealSlot, NutrientProfile, Recipe } from './types.ts'
import { netCarbs, scaleProfile, sumProfiles } from './nutrients.ts'
import { withinRemaining } from './policy.ts'

export function perServing(recipe: Recipe, foods: readonly Food[]): NutrientProfile | null {
  const parts: NutrientProfile[] = []
  for (const ingredient of recipe.ingredients) {
    const food = foods.find((item) => item.id === ingredient.foodId)
    if (!food) return null
    parts.push(scaleProfile(food.per100g, ingredient.grams / 100))
  }
  const servings = recipe.servings > 0 ? recipe.servings : 1
  return scaleProfile(sumProfiles(parts), 1 / servings)
}

export type RecipeQuery = {
  readonly keyword: string
  readonly meal: MealSlot | null
  readonly maxMinutes: number | null
  readonly remainingNet: number | null
  readonly foods: readonly Food[]
}

export function filterRecipes(recipes: readonly Recipe[], query: RecipeQuery): Recipe[] {
  const keyword = query.keyword.trim().toLowerCase()
  return recipes.filter((recipe) => {
    if (query.meal && recipe.meal !== query.meal) return false
    if (query.maxMinutes !== null && recipe.minutes > query.maxMinutes) return false
    if (keyword) {
      const ingredientNames = recipe.ingredients.map((ingredient) => {
        return query.foods.find((food) => food.id === ingredient.foodId)?.name ?? ''
      })
      const haystack = `${recipe.name} ${recipe.tips} ${ingredientNames.join(' ')}`.toLowerCase()
      if (!haystack.includes(keyword)) return false
    }
    if (query.remainingNet !== null) {
      const profile = perServing(recipe, query.foods)
      if (!profile) return false
      if (!withinRemaining(netCarbs(profile), query.remainingNet)) return false
    }
    return true
  })
}
