import type { CarbSignal, KetoFit, KetoPolicy, NutrientProfile } from './types.ts'
import { macroCalories, macroRatios, netCarbs } from './nutrients.ts'

export const DEFAULT_POLICY: KetoPolicy = {
  netCarbLimit: 20,
  fatRatio: 0.75,
  proteinRatio: 0.2,
  carbRatio: 0.05,
}

export function ratiosCloseToOne(policy: KetoPolicy): boolean {
  return Math.abs(policy.fatRatio + policy.proteinRatio + policy.carbRatio - 1) <= 0.005
}

export function carbSignal(consumed: number, limit: number): CarbSignal {
  if (!(limit > 0)) return consumed > 0 ? 'over' : 'ok'
  const ratio = consumed / limit
  if (ratio > 1) return 'over'
  if (ratio >= 0.8) return 'warn'
  return 'ok'
}

export function remainingNet(consumed: number, policy: KetoPolicy): number {
  return policy.netCarbLimit - consumed
}

export function ketoFit(profile: NutrientProfile): KetoFit {
  const net = netCarbs(profile)
  const ratios = macroRatios(profile)
  if (net > 12) return '需控量'
  if (ratios.fat >= 0.65 && net <= 8) return '黄金生酮'
  if (ratios.protein >= 0.3 && net <= 10) return '高蛋白低碳'
  if (net > 8) return '需控量'
  if (ratios.fat >= 0.55 && net <= 10) return '黄金生酮'
  if (macroCalories(profile) === 0 && net <= 8) return '黄金生酮'
  return '需控量'
}

export function withinRemaining(perServingNet: number, remaining: number): boolean {
  if (remaining < 0) return false
  return perServingNet <= remaining
}
