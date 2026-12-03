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

export function shiftMonth(iso: string, delta: number): string {
  const [yearText, monthText, dayText] = iso.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const moved = new Date(Date.UTC(year, month - 1 + delta, 1))
  const last = new Date(Date.UTC(moved.getUTCFullYear(), moved.getUTCMonth() + 1, 0)).getUTCDate()
  const y = moved.getUTCFullYear()
  const m = String(moved.getUTCMonth() + 1).padStart(2, '0')
  const d = String(Math.min(day, last)).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function monthGrid(iso: string): (string | null)[] {
  const [yearText, monthText] = iso.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null)
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${yearText}-${monthText}-${String(day).padStart(2, '0')}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function dateRange(endIso: string, days: number): string[] {
  const dates: string[] = []
  for (let index = days - 1; index >= 0; index -= 1) {
    dates.push(addDays(endIso, -index))
  }
  return dates
}
