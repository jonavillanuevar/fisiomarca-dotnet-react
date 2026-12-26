import type { MouseEvent } from 'react'

/** Actualiza las variables CSS del brillo que sigue al cursor dentro de una tarjeta. */
export function handleSpotlightMove(event: MouseEvent<HTMLElement>) {
  const element = event.currentTarget
  const rect = element.getBoundingClientRect()
  element.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  element.style.setProperty('--my', `${event.clientY - rect.top}px`)
}
