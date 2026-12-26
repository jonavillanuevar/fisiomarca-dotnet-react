import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'

interface ParallaxImageProps {
  src: string
  alt: string
  className?: string
  imgClassName?: string
  /** Recorrido vertical en % mientras la tarjeta cruza el viewport (máx. recomendado: 10). */
  distance?: number
  priority?: boolean
}

/**
 * Imagen con parallax leve ligado al scroll. El contenedor debe tener altura
 * (por ejemplo `h-full w-full` dentro de un wrapper con aspect ratio).
 */
export function ParallaxImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  distance = 9,
  priority = false,
}: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [`-${distance}%`, `${distance}%`])

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        style={reduceMotion ? undefined : { y, scale: 1.24 }}
        className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  )
}
