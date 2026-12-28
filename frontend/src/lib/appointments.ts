const LIMA_TIME_ZONE = 'America/Lima'

/**
 * Las fechas de la API son UTC. Si llegaran sin sufijo de zona (p. ej. "2027-01-20T12:00:00"),
 * se interpretan como UTC para no convertirlas como si fueran hora local del navegador.
 */
function parseUtc(utc: string): Date {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(utc)
  return new Date(hasZone ? utc : `${utc}Z`)
}

/** Fecha de hoy en Lima como yyyy-MM-dd (para inputs type=date). */
export function todayLimaInput(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LIMA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** Fecha yyyy-MM-dd de una cita (UTC) en hora de Lima. */
export function limaDateInputFromUtc(utc: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LIMA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parseUtc(utc))
}

/** Siguiente día hábil (lunes a viernes) a partir de mañana, como yyyy-MM-dd. */
export function nextBusinessDateInput(): string {
  const today = todayLimaInput()
  const [year, month, day] = today.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  for (let offset = 0; offset < 8; offset++) {
    date.setUTCDate(date.getUTCDate() + 1)
    const weekday = date.getUTCDay()
    if (weekday !== 0 && weekday !== 6) {
      return date.toISOString().slice(0, 10)
    }
  }

  return today
}

/** "lunes, 11 de enero de 2027" a partir de yyyy-MM-dd. */
export function formatDateInputLong(date: string): string {
  const parsed = new Date(`${date}T12:00:00Z`)
  return new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

export interface LimaDateParts {
  weekday: string
  day: string
  month: string
  year: string
}

/** Partes de fecha en Lima para mostrar en tarjetas de cita. */
export function limaDateParts(utc: string): LimaDateParts {
  const date = parseUtc(utc)
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-PE', { ...options, timeZone: LIMA_TIME_ZONE }).format(date).replace('.', '')

  return {
    weekday: format({ weekday: 'short' }),
    day: format({ day: '2-digit' }),
    month: format({ month: 'short' }),
    year: format({ year: 'numeric' }),
  }
}

/** "07:00" en Lima a partir de un UTC ISO. */
export function limaTime(utc: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: LIMA_TIME_ZONE,
  }).format(parseUtc(utc))
}

/** "07:00 – 07:45" en Lima. */
export function limaTimeRange(startUtc: string, endUtc: string): string {
  return `${limaTime(startUtc)} – ${limaTime(endUtc)}`
}

/** Horas que faltan desde ahora hasta una fecha UTC ISO (negativo si ya pasó). */
export function hoursUntil(utc: string): number {
  return (parseUtc(utc).getTime() - Date.now()) / 3_600_000
}

/** "28 dic 2026, 11:52" en Lima a partir de un UTC ISO. */
export function limaDateTime(utc: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: LIMA_TIME_ZONE,
  })
    .format(parseUtc(utc))
    .replace('.', '')
}
