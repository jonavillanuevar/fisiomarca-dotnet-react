import { Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'

interface AuthHeroProps {
  eyebrow: string
  title: ReactNode
  description: string
}

/** Portada oscura reutilizable para las páginas de cuenta (login, registro, perfil, panel). */
export function AuthHero({ eyebrow, title, description }: AuthHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -left-20 bottom-0 h-56 w-56 bg-aqua/[0.06]" />
        <div className="absolute -right-8 top-10 h-40 w-40 border border-aqua/25" />
        <div className="absolute bottom-16 right-[22%] hidden h-14 w-14 bg-aqua/80 lg:block" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-32 sm:px-6 lg:px-8 lg:pb-36 lg:pt-40">
        <span className="inline-flex items-center gap-2 rounded-[2px] border border-paper/20 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="mt-6 max-w-3xl font-display text-[2.6rem] font-extrabold uppercase leading-[0.9] tracking-[-0.05em] text-paper [font-stretch:84%] sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-[1.7] text-paper/65 sm:text-base">
          {description}
        </p>
      </div>
    </section>
  )
}
