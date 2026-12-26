/** Formatea un monto en soles sin decimales innecesarios: 80 -> "S/ 80", 55.5 -> "S/ 55.50". */
export function formatSoles(amount: number): string {
  const formatted = Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2)
  return `S/ ${formatted}`
}
