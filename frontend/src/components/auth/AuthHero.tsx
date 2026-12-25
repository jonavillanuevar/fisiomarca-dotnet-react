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
    <section className="relative isolate overflow-hidden bg-night text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -left-28 -top-32 h-[30rem] w-[30rem] rounded-full bg-aqua/[0.07]" />
        <div className="absolute -right-24 top-6 h-[26rem] w-[26rem] rounded-full border-[40px] border-teal/20" />
        <div className="absolute bottom-4 right-[22%] hidden h-24 w-24 rotate-12 rounded-[1.75rem] bg-primary/60 lg:block" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-32 sm:px-6 lg:px-8 lg:pb-36 lg:pt-40">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-aqua backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="mt-6 max-w-3xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
          {description}
        </p>
      </div>
    </section>
  )
}
