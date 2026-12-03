import type { MacroRatios, NutrientProfile } from './types.ts'

export function netCarbs(profile: NutrientProfile): number {
  return Math.max(0, profile.totalCarbs - profile.fiber)
}

export function macroCalories(profile: NutrientProfile): number {
  return profile.fat * 9 + profile.protein * 4 + netCarbs(profile) * 4
}

export function macroRatios(profile: NutrientProfile): MacroRatios {
  const calories = macroCalories(profile)
  if (calories === 0) return { fat: 0, protein: 0, carb: 0 }
  return {
    fat: (profile.fat * 9) / calories,
    protein: (profile.protein * 4) / calories,
    carb: (netCarbs(profile) * 4) / calories,
  }
}

export function format1(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return rounded.toFixed(1)
}

export function scaleProfile(profile: NutrientProfile, factor: number): NutrientProfile {
  return {
    fat: profile.fat * factor,
    protein: profile.protein * factor,
    totalCarbs: profile.totalCarbs * factor,
    fiber: profile.fiber * factor,
  }
}

export function sumProfiles(profiles: readonly NutrientProfile[]): NutrientProfile {
  let fat = 0
  let protein = 0
  let totalCarbs = 0
  let fiber = 0
  for (const profile of profiles) {
    fat += profile.fat
    protein += profile.protein
    totalCarbs += profile.totalCarbs
    fiber += profile.fiber
  }
  return { fat, protein, totalCarbs, fiber }
}

export function zeroProfile(): NutrientProfile {
  return { fat: 0, protein: 0, totalCarbs: 0, fiber: 0 }
}
