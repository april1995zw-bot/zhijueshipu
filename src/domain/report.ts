import type {
  DailyElectrolytes,
  DailyWater,
  DailyWeight,
  DayLog,
  DietPolicy,
  FoodLogEntry,
  Sensation,
} from './types.ts'
import { policyForDay } from './days.ts'
import { dateRange } from './dates.ts'
import { entriesOn, sumEntries } from './log.ts'
import { format1, macroCalories, macroRatios, netCarbs } from './nutrients.ts'

export type AgentReportInput = {
  readonly endDate: string
  readonly days: 1 | 7
  readonly today: string
  readonly policy: DietPolicy
  readonly dayLogs: readonly DayLog[]
  readonly entries: readonly FoodLogEntry[]
  readonly weights: readonly DailyWeight[]
  readonly water: readonly DailyWater[]
  readonly electrolytes: readonly DailyElectrolytes[]
}

function ratioLine(label: string, profileFat: number, profileProtein: number, profileCarb: number): string {
  return `${label} 脂肪 ${format1(profileFat * 100)}% / 蛋白质 ${format1(profileProtein * 100)}% / 碳水 ${format1(profileCarb * 100)}%`
}

function budgetLine(net: number, limit: number): string {
  const left = limit - net
  if (left >= 0) return `净碳水 ${format1(net)} g，上限 ${format1(limit)} g，剩余 ${format1(left)} g`
  return `净碳水 ${format1(net)} g，上限 ${format1(limit)} g，超出 ${format1(-left)} g`
}

function sensationLine(sensation: Sensation | undefined): string {
  if (!sensation || (sensation.tags.length === 0 && !sensation.note)) return '身体知觉：没有记录'
  const tags = sensation.tags.length > 0 ? sensation.tags.join('、') : '没有标签'
  const note = sensation.note ? `备注：${sensation.note}` : '没有备注'
  return `身体知觉：${tags}。${note}`
}

function dayBlock(date: string, input: AgentReportInput): string {
  const dayEntries = entriesOn(input.entries, date)
  const profile = sumEntries(dayEntries)
  const ratios = macroRatios(profile)
  const net = netCarbs(profile)
  const policy = policyForDay(input.dayLogs, date, input.policy, input.today)
  const sensation = input.dayLogs.find((item) => item.date === date)?.sensation
  const weight = input.weights.find((item) => item.date === date)
  const water = input.water.find((item) => item.date === date)
  const electrolytes = input.electrolytes.find((item) => item.date === date)
  const foods =
    dayEntries.length === 0
      ? '食物：这天没有饮食记录。'
      : ['食物：', ...dayEntries.map((entry) => `- ${entry.name} ${entry.amountLabel}`)].join('\n')
  const lines = [
    `## ${date}`,
    `当日策略：${policy.name}`,
    `热量 ${format1(macroCalories(profile))} kcal`,
    ratioLine('实际比例', ratios.fat, ratios.protein, ratios.carb),
    budgetLine(net, policy.netCarbLimit),
    foods,
    sensationLine(sensation),
    `体重：${weight ? `${format1(weight.kg)} kg` : '没有记录'}`,
    `饮水：${format1(water?.ml ?? 0)} ml`,
    `电解质：钠 ${format1(electrolytes?.sodiumMg ?? 0)} mg，钾 ${format1(electrolytes?.potassiumMg ?? 0)} mg，镁 ${format1(electrolytes?.magnesiumMg ?? 0)} mg`,
  ]
  return lines.join('\n')
}

function weightTrend(dates: readonly string[], weights: readonly DailyWeight[]): string {
  const points = dates.flatMap((date) => {
    const found = weights.find((item) => item.date === date)
    return found ? [`${date} ${format1(found.kg)} kg`] : []
  })
  if (points.length === 0) return '## 体重趋势\n这几天没有体重。'
  const logged = dates.flatMap((date) => {
    const found = weights.find((item) => item.date === date)
    return found ? [found] : []
  })
  const lines = ['## 体重趋势', ...points]
  if (logged.length >= 2) {
    const delta = logged[logged.length - 1].kg - logged[0].kg
    const signed = delta > 0 ? `+${format1(delta)}` : format1(delta)
    lines.push(`变化 ${signed} kg`)
  }
  return lines.join('\n')
}

export function buildAgentReport(input: AgentReportInput): string {
  const dates = dateRange(input.endDate, input.days)
  const scope = input.days === 1 ? `${input.endDate}（今日）` : `${dates[0]} 至 ${input.endDate}（最近 7 天）`
  const header = [
    '# 知觉食谱简报',
    `范围：${scope}`,
    '',
    '## 当前策略',
    input.policy.name,
    `净碳水上限 ${format1(input.policy.netCarbLimit)} g`,
    ratioLine('目标比例', input.policy.fatRatio, input.policy.proteinRatio, input.policy.carbRatio),
  ]
  const days = dates.map((date) => dayBlock(date, input))
  const parts = [header.join('\n'), ...days, weightTrend(dates, input.weights)]
  if (input.days === 7) {
    const windowEntries = input.entries.filter((entry) => dates.includes(entry.date))
    const profile = sumEntries(windowEntries)
    const ratios = macroRatios(profile)
    const net = netCarbs(profile)
    parts.push(
      [
        '## 这 7 天合计',
        `热量 ${format1(macroCalories(profile))} kcal`,
        ratioLine('实际比例', ratios.fat, ratios.protein, ratios.carb),
        budgetLine(net, input.policy.netCarbLimit * 7),
      ].join('\n'),
    )
  }
  return `${parts.join('\n\n')}\n`
}
