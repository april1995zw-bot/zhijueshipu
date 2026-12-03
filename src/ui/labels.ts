import type { CarbSignal, MealSlot, TrafficLight } from '../domain/types.ts'

export const STATUS_LABEL: Record<TrafficLight, string> = {
  green: '绿灯',
  yellow: '黄灯',
  red: '红灯',
}

export const SIGNAL_LABEL: Record<CarbSignal, string> = {
  ok: '还够',
  warn: '接近上限',
  over: '超出',
}

export const MEAL_LABEL: Record<MealSlot, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  soup: '汤',
  drink: '饮品',
  snack: '加餐',
}

export const MEAL_ORDER: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner', 'soup', 'drink', 'snack']
