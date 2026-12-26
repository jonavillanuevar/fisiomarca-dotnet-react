import { todayLimaInput } from './appointments'

export type RangePreset = 'today' | 'week' | 'month' | 'custom'

export interface DateRange {
  from: string
  to: string
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function parseDateInput(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function toDateInput(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function isValidDateInput(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  return toDateInput(parseDateInput(value)) === value
}

export function addDaysInput(date: string, days: number): string {
  const parsed = parseDateInput(date)
  parsed.setUTCDate(parsed.getUTCDate() + days)
  return toDateInput(parsed)
}

/** Lunes a domingo de la semana actual en hora de Lima. */
export function weekRangeLima(today = todayLimaInput()): DateRange {
  const parsed = parseDateInput(today)
  const mondayOffset = (parsed.getUTCDay() + 6) % 7
  const from = addDaysInput(today, -mondayOffset)
  return { from, to: addDaysInput(from, 6) }
}

/** Primer y último día del mes calendario actual en hora de Lima. */
export function monthRangeLima(today = todayLimaInput()): DateRange {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const monthText = String(month).padStart(2, '0')
  return {
    from: `${year}-${monthText}-01`,
    to: `${year}-${monthText}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function rangeForPreset(preset: RangePreset, today = todayLimaInput()): DateRange {
  if (preset === 'today') return { from: today, to: today }
  if (preset === 'week') return weekRangeLima(today)
  return monthRangeLima(today)
}

function longDate(date: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parseDateInput(date))
}

/** "3 de febrero de 2027" o "3 – 4 de febrero de 2027". */
export function formatRangeLabel(range: DateRange): string {
  if (range.from === range.to) {
    const label = longDate(range.from)
    return label.charAt(0).toUpperCase() + label.slice(1)
  }

  if (range.from.slice(0, 7) === range.to.slice(0, 7)) {
    const fromDay = Number(range.from.slice(8, 10))
    const toText = longDate(range.to)
    const label = `${fromDay} – ${toText}`
    return label.charAt(0).toUpperCase() + label.slice(1)
  }

  const fromText = longDate(range.from)
  const toText = longDate(range.to)
  const label = `${fromText} – ${toText}`
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** "febrero de 2027" a partir de yyyy-MM. */
export function formatMonthLabel(month: string): string {
  const label = new Intl.DateTimeFormat('es-PE', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parseDateInput(`${month}-01`))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Desplaza un mes yyyy-MM la cantidad indicada (p. ej. -1 para el anterior). */
export function shiftMonth(month: string, delta: number): string {
  const year = Number(month.slice(0, 4))
  const monthIndex = Number(month.slice(5, 7)) - 1 + delta
  const shifted = new Date(Date.UTC(year, monthIndex, 1))
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`
}

export interface MonthCell {
  date: string | null
  day: number | null
}

/** Celdas del mes que empieza en lunes (L M X J V S D). */
export function buildMonthGrid(month: string): MonthCell[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, monthNumber - 1, 1))
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const mondayOffset = (first.getUTCDay() + 6) % 7
  const cells: MonthCell[] = []

  for (let i = 0; i < mondayOffset; i++) {
    cells.push({ date: null, day: null })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${String(monthNumber).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    cells.push({ date, day })
  }

  while (cells.length % 7 !== 0) {
    cells.push({ date: null, day: null })
  }

  return cells
}

/** Días continuos del rango (para completar la gráfica aunque no haya citas). */
export function eachDayInRange(range: DateRange): string[] {
  const days: string[] = []
  let current = range.from
  let guard = 0
  while (current <= range.to && guard < 370) {
    days.push(current)
    current = addDaysInput(current, 1)
    guard++
  }
  return days
}
