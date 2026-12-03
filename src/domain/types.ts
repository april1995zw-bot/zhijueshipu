export type NutrientProfile = {
  readonly fat: number
  readonly protein: number
  readonly totalCarbs: number
  readonly fiber: number
}

export type TrafficLight = 'green' | 'yellow' | 'red'

export type DietFit = '契合当前策略' | '高蛋白低碳' | '需控量'

export type CarbSignal = 'ok' | 'warn' | 'over'

export type MacroRatios = {
  readonly fat: number
  readonly protein: number
  readonly carb: number
}

export type Food = {
  readonly id: string
  readonly name: string
  readonly category: string
  readonly per100g: NutrientProfile
  readonly servingHint: string
  readonly note: string
}

export type RecipeIngredient = {
  readonly foodId: string
  readonly grams: number
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'soup' | 'drink' | 'snack'

export type Recipe = {
  readonly id: string
  readonly name: string
  readonly meal: MealSlot
  readonly minutes: number
  readonly servings: number
  readonly ingredients: readonly RecipeIngredient[]
  readonly steps: readonly string[]
  readonly tips: string
}

export type AmountUnit = 'g' | 'serving'

export type LogSource = 'food' | 'recipe' | 'preset'

export type FoodLogEntry = {
  readonly id: string
  readonly date: string
  readonly name: string
  readonly quantity: number
  readonly unit: AmountUnit
  readonly amountLabel: string
  readonly baseNutrients: NutrientProfile
  readonly nutrients: NutrientProfile
  readonly source: LogSource
  readonly sourceId: string | null
}

export type PresetItem = {
  readonly name: string
  readonly quantity: number
  readonly unit: AmountUnit
  readonly amountLabel: string
  readonly baseNutrients: NutrientProfile
  readonly nutrients: NutrientProfile
  readonly source: LogSource
  readonly sourceId: string | null
}

export type MealPreset = {
  readonly id: string
  readonly name: string
  readonly items: readonly PresetItem[]
}

export type DailyWeight = {
  readonly date: string
  readonly kg: number
}

export type DailyWater = {
  readonly date: string
  readonly ml: number
}

export type DailyElectrolytes = {
  readonly date: string
  readonly sodiumMg: number
  readonly potassiumMg: number
  readonly magnesiumMg: number
}

export type ElectrolyteShortcut = {
  readonly id: string
  readonly label: string
  readonly sodiumMg: number
  readonly potassiumMg: number
  readonly magnesiumMg: number
}

export type DietPolicy = {
  readonly id: string
  readonly name: string
  readonly netCarbLimit: number
  readonly fatRatio: number
  readonly proteinRatio: number
  readonly carbRatio: number
  readonly greenMax: number
  readonly yellowMax: number
}

export type Sensation = {
  readonly tags: readonly string[]
  readonly note?: string
}

export type DayLog = {
  readonly date: string
  readonly policySnapshot?: DietPolicy
  readonly sensation?: Sensation
}

export type KetoState = {
  readonly version: 1
  readonly policy: DietPolicy
  readonly customFoods: readonly Food[]
  readonly customRecipes: readonly Recipe[]
  readonly entries: readonly FoodLogEntry[]
  readonly presets: readonly MealPreset[]
  readonly weights: readonly DailyWeight[]
  readonly water: readonly DailyWater[]
  readonly electrolytes: readonly DailyElectrolytes[]
  readonly shortcuts: readonly ElectrolyteShortcut[]
  readonly dayLogs: readonly DayLog[]
}
