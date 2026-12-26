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
  up: { opacity: 0, y: 34 },
  scale: { opacity: 0, y: 22, scale: 0.95 },
  tilt: { opacity: 0, y: 46, scale: 0.94, rotateX: 10 },
  left: { opacity: 0, x: -36 },
  right: { opacity: 0, x: 36 },
  clip: { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
}

const visible = {
  opacity: 1,
  y: 0,
  x: 0,
  scale: 1,
  rotateX: 0,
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
      whileInView={visible}
      viewport={{ once: true, amount, margin: '0px 0px -70px 0px' }}
      transition={{
        duration: reduceMotion ? 0 : variant === 'tilt' ? 0.85 : 0.72,
        delay: reduceMotion ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  )
}
