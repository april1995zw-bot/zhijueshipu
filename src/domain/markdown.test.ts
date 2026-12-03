import { describe, expect, it } from 'vitest'
import { parseRecipeMarkdown, serializeRecipes } from './markdown.ts'
import type { Food, Recipe } from './types.ts'

const foods: readonly Food[] = [
  {
    id: 'pork-belly',
    name: '五花肉',
    category: '肉类',
    per100g: { fat: 35, protein: 14, totalCarbs: 0, fiber: 0 },
    servingHint: '一块约80g',
    ketoStatus: 'green',
    ketoNote: '测试',
  },
]

const recipe: Recipe = {
  id: 'garlic-pork',
  name: '蒜香煎五花肉',
  meal: 'lunch',
  minutes: 18,
  servings: 1,
  ingredients: [{ foodId: 'pork-belly', grams: 160 }],
  steps: ['冷锅下肉，煎到出油。'],
  tips: '油太多就倒掉一些。',
}

describe('recipe markdown', () => {
  it('round-trips a recipe', () => {
    const markdown = serializeRecipes([recipe], foods)
    expect(markdown).toContain('# 蒜香煎五花肉')
    expect(markdown).toContain('- 餐次: 正餐')
    expect(markdown).toContain('- 五花肉 160g')
    let n = 0
    const parsed = parseRecipeMarkdown(markdown, foods, () => `id-${n++}`)
    expect(parsed.errors).toEqual([])
    expect(parsed.recipes).toHaveLength(1)
    const next = parsed.recipes[0]
    expect(next?.name).toBe(recipe.name)
    expect(next?.meal).toBe(recipe.meal)
    expect(next?.minutes).toBe(recipe.minutes)
    expect(next?.servings).toBe(recipe.servings)
    expect(next?.ingredients).toEqual(recipe.ingredients)
    expect(next?.steps).toEqual(recipe.steps)
    expect(next?.tips).toBe(recipe.tips)
  })

  it('reports a missing food name instead of dropping the file quietly', () => {
    const markdown = [
      '# 坏的',
      '- 餐次: 正餐',
      '- 耗时: 5 分钟',
      '- 份数: 1',
      '## 配料',
      '- 不存在的东西 10g',
      '## 做法',
      '1. 无',
      '## 避坑',
      '无',
    ].join('\n')
    const parsed = parseRecipeMarkdown(markdown, foods, () => 'x')
    expect(parsed.recipes).toHaveLength(0)
    expect(parsed.errors.some((issue) => issue.message.includes('不存在的东西'))).toBe(true)
  })
})
