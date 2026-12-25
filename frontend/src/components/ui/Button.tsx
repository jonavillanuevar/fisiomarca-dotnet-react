import type { ReactNode } from 'react'

/**
 * Chip translúcido que envuelve el icono dentro de un botón `.btn`.
 * El estilo del chip (color y fondo) depende de la variante del botón.
 */
export function ButtonIcon({ children }: { children: ReactNode }) {
  return (
    <span className="btn-icon" aria-hidden="true">
      {children}
    </span>
  )
}
