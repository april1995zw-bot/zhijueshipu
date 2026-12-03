import type { DietPolicy } from '../domain/types.ts'

export const STRICT_KETO: DietPolicy = {
  id: 'strict-keto',
  name: '严格生酮',
  netCarbLimit: 20,
  fatRatio: 0.75,
  proteinRatio: 0.2,
  carbRatio: 0.05,
  greenMax: 5,
  yellowMax: 15,
}

export const MODERATE_LOW_CARB: DietPolicy = {
  id: 'moderate-low-carb',
  name: '温和低碳',
  netCarbLimit: 50,
  fatRatio: 0.6,
  proteinRatio: 0.25,
  carbRatio: 0.15,
  greenMax: 10,
  yellowMax: 25,
}

export const BALANCED_CONTROL: DietPolicy = {
  id: 'balanced-control',
  name: '均衡控糖',
  netCarbLimit: 100,
  fatRatio: 0.35,
  proteinRatio: 0.3,
  carbRatio: 0.35,
  greenMax: 20,
  yellowMax: 40,
}

export const DIET_POLICIES: readonly DietPolicy[] = [STRICT_KETO, MODERATE_LOW_CARB, BALANCED_CONTROL]
