const dayFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

const intFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })

export function formatMonth(iso: string): string {
  const [year, month] = iso.split('-')
  return `${year}年${Number(month)}月`
}

export function formatDay(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return dayFormat.format(new Date(year, (month ?? 1) - 1, day ?? 1))
}

export function formatInt(value: number): string {
  return intFormat.format(Math.round(value))
}
