import type { CarbSignal, DietFit, DietPolicy, NutrientProfile, TrafficLight } from './types.ts'
import { macroCalories, macroRatios, netCarbs } from './nutrients.ts'

export const STRICT_POLICY: DietPolicy = {
  id: 'strict-keto',
  name: '严格生酮',
  netCarbLimit: 20,
  fatRatio: 0.75,
  proteinRatio: 0.2,
  carbRatio: 0.05,
  greenMax: 5,
  yellowMax: 15,
}

export function ratiosCloseToOne(policy: DietPolicy): boolean {
  return Math.abs(policy.fatRatio + policy.proteinRatio + policy.carbRatio - 1) <= 0.005
}

export function foodLight(profile: NutrientProfile, policy: DietPolicy): TrafficLight {
  const net = netCarbs(profile)
  if (net <= policy.greenMax) return 'green'
  if (net <= policy.yellowMax) return 'yellow'
  return 'red'
}

export function customPolicy(
  base: DietPolicy,
  next: Pick<DietPolicy, 'netCarbLimit' | 'fatRatio' | 'proteinRatio' | 'carbRatio'>,
): DietPolicy {
  return {
    id: 'custom',
    name: '自定义',
    netCarbLimit: next.netCarbLimit,
    fatRatio: next.fatRatio,
    proteinRatio: next.proteinRatio,
    carbRatio: next.carbRatio,
    greenMax: base.greenMax,
    yellowMax: base.yellowMax,
  }
}

export function carbSignal(consumed: number, limit: number): CarbSignal {
  if (!(limit > 0)) return consumed > 0 ? 'over' : 'ok'
  const ratio = consumed / limit
  if (ratio > 1) return 'over'
  if (ratio >= 0.8) return 'warn'
  return 'ok'
}

export function remainingNet(consumed: number, policy: DietPolicy): number {
  return policy.netCarbLimit - consumed
}

export function dietFit(profile: NutrientProfile, policy: DietPolicy): DietFit {
  const net = netCarbs(profile)
  const ratios = macroRatios(profile)
  const limit = policy.netCarbLimit
  if (!(limit > 0)) return net > 0 ? '需控量' : '契合当前策略'
  if (net > limit * 0.5) return '需控量'
  if (ratios.protein >= 0.3 && net <= limit * 0.4) return '高蛋白低碳'
  if (macroCalories(profile) === 0 || net <= limit * 0.15) return '契合当前策略'
  const fatGap = Math.abs(ratios.fat - policy.fatRatio)
  const carbGap = Math.abs(ratios.carb - policy.carbRatio)
  if (fatGap <= 0.15 && carbGap <= 0.12 && net <= limit * 0.45) return '契合当前策略'
  return '需控量'
}

export function withinRemaining(perServingNet: number, remaining: number): boolean {
  if (remaining < 0) return false
  return perServingNet <= remaining
}
