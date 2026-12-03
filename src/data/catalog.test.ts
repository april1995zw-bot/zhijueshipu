import { describe, expect, it } from 'vitest'
import { ketoFit } from '../domain/policy.ts'
import { netCarbs } from '../domain/nutrients.ts'
import { perServing } from '../domain/recipes.ts'
import { FOODS } from './foods.ts'
import { RECIPES } from './recipes.ts'

describe('builtin catalog', () => {
  it('has enough foods and recipes, resolvable ingredients, and all three fit labels', () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(70)
    expect(RECIPES.length).toBeGreaterThanOrEqual(18)
    const ids = new Set(FOODS.map((food) => food.id))
    expect(new Set(FOODS.map((food) => food.name)).size).toBe(FOODS.length)
    const labels = new Set<string>()
    const detail: string[] = []
    for (const recipe of RECIPES) {
      for (const ingredient of recipe.ingredients) {
        expect(ids.has(ingredient.foodId), `${recipe.name} missing ${ingredient.foodId}`).toBe(true)
      }
      const profile = perServing(recipe, FOODS)
      expect(profile, recipe.name).not.toBeNull()
      if (!profile) continue
      const fit = ketoFit(profile)
      labels.add(fit)
      detail.push(`${recipe.name} ${fit} net ${netCarbs(profile).toFixed(2)}`)
    }
    expect(labels.has('黄金生酮'), detail.join('\n')).toBe(true)
    expect(labels.has('高蛋白低碳'), detail.join('\n')).toBe(true)
    expect(labels.has('需控量'), detail.join('\n')).toBe(true)
  })
})
