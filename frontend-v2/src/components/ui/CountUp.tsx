import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

interface CountUpProps {
  value: number
  suffix?: string
  className?: string
  suffixClassName?: string
}

/** Cuenta desde 0 hasta el valor cuando el número entra en pantalla. */
export function CountUp({ value, suffix, className, suffixClassName }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: false, margin: '-40px' })
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView || reduceMotion) return
    const controls = animate(0, value, {
      duration: 1.25,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [inView, reduceMotion, value])

  return (
    <span ref={ref} className={className}>
      {reduceMotion ? value : display}
      {suffix && <span className={suffixClassName}>{suffix}</span>}
    </span>
  )
}
