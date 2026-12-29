import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

type RevealVariant = 'up' | 'scale' | 'tilt' | 'left' | 'right' | 'clip'

interface RevealProps {
  children: ReactNode
  delay?: number
  className?: string
  variant?: RevealVariant
  amount?: number
}

const hiddenByVariant: Record<RevealVariant, Record<string, number | string>> = {
  up: { opacity: 0, y: 44 },
  scale: { opacity: 0, y: 28, scale: 0.92 },
  tilt: { opacity: 0, y: 64, scale: 0.9, rotateX: 16 },
  left: { opacity: 0, x: -52 },
  right: { opacity: 0, x: 52 },
  clip: { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
}

// `visible` no lleva clipPath: si se aplicara a todos los bloques, el borde de la caja
// recortaría los descendentes de las letras (g, p, q, y) de los títulos. Solo la variante
// `clip` usa ese recorte, que es parte de su animación.
const visible = {
  opacity: 1,
  y: 0,
  x: 0,
  scale: 1,
  rotateX: 0,
}

const visibleWithClip = {
  ...visible,
  clipPath: 'inset(0 0% 0 0)',
}

/**
 * Aparición al hacer scroll.
 * - `up`: textos y bloques generales.
 * - `tilt`: tarjetas que se elevan desde abajo con una inclinación 3D que se asienta.
 * - `scale` / `clip`: bandas e imágenes.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  variant = 'up',
  amount = 0.18,
}: RevealProps) {
  const reduceMotion = useReducedMotion()
  const initial = reduceMotion ? false : hiddenByVariant[variant]

  return (
    <motion.div
      className={className}
      style={
        variant === 'tilt'
          ? { transformPerspective: 1100, transformOrigin: 'center bottom' }
          : undefined
      }
      initial={initial}
      whileInView={variant === 'clip' ? visibleWithClip : visible}
      // `once: false` hace que la animación se repita cada vez que la tarjeta
      // vuelve a entrar al viewport, tanto al bajar como al subir.
      viewport={{ once: false, amount, margin: '0px 0px -60px 0px' }}
      transition={{
        duration: reduceMotion ? 0 : variant === 'tilt' ? 0.95 : 0.8,
        delay: reduceMotion ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  )
}
