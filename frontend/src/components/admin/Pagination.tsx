import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  /** Etiqueta del elemento en singular y plural (p. ej. "cita" / "citas"). */
  itemLabel?: [string, string]
  disabled?: boolean
}

function visiblePages(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }

  const pages = new Set<number>([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result: (number | 'ellipsis')[] = []
  let previous = 0

  for (const page of sorted) {
    if (previous !== 0 && page - previous > 1) {
      result.push('ellipsis')
    }
    result.push(page)
    previous = page
  }

  return result
}

/**
 * Paginación reutilizable del panel: muestra el rango visible, el total y botones
 * de página anterior/siguiente + números de página. Oculta los controles numéricos
 * cuando solo hay una página, pero mantiene el conteo siempre visible.
 */
export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  itemLabel = ['registro', 'registros'],
  disabled = false,
}: PaginationProps) {
  if (totalItems === 0) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize + 1
  const end = Math.min(totalItems, safePage * pageSize)
  const [singular, plural] = itemLabel
  const pages = visiblePages(safePage, totalPages)

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-col gap-3 rounded-[1.6rem] border border-line bg-white px-4 py-3.5 shadow-[0_20px_45px_-38px_rgba(3,15,43,0.35)] sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs font-semibold text-muted" aria-live="polite">
        Mostrando <span className="font-extrabold text-ink">{start}</span>–
        <span className="font-extrabold text-ink">{end}</span> de{' '}
        <span className="font-extrabold text-ink">{totalItems}</span>{' '}
        {totalItems === 1 ? singular : plural}
      </p>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Página anterior"
            className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition hover:border-electric/40 hover:text-electric disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {pages.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="grid h-9 w-7 place-items-center text-sm font-bold text-muted"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                disabled={disabled}
                onClick={() => onPageChange(item)}
                aria-label={`Página ${item}`}
                aria-current={item === safePage ? 'page' : undefined}
                className={`grid h-9 min-w-9 place-items-center rounded-full px-2 text-xs font-extrabold transition ${
                  item === safePage
                    ? 'bg-electric text-white shadow-[0_10px_22px_-12px_rgba(31,91,255,0.9)]'
                    : 'border border-line text-muted hover:border-electric/40 hover:text-electric'
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={disabled || safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Página siguiente"
            className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition hover:border-electric/40 hover:text-electric disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  )
}
