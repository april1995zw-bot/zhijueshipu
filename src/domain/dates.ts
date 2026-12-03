export function addDays(iso: string, delta: number): string {
  const [yearText, monthText, dayText] = iso.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const utc = new Date(Date.UTC(year, month - 1, day + delta))
  const y = utc.getUTCFullYear()
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0')
  const d = String(utc.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dateRange(endIso: string, days: number): string[] {
  const dates: string[] = []
  for (let index = days - 1; index >= 0; index -= 1) {
    dates.push(addDays(endIso, -index))
  }
  return dates
}
