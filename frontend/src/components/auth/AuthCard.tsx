import type { ReactNode } from 'react'

interface AuthCardProps {
  children: ReactNode
  wide?: boolean
}

/** Tarjeta blanca sobre fondo azul marino para login, registro y recuperación. */
export function AuthCard({ children, wide = false }: AuthCardProps) {
  return (
    <section className="relative overflow-hidden bg-navy px-4 pb-20 pt-32 text-white sm:px-6 lg:pt-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-electric/10 blur-3xl"
      />
      <div className={`relative mx-auto w-full ${wide ? 'max-w-[860px]' : 'max-w-[540px]'}`}>
        <div className="rounded-[2.2rem] bg-white p-6 text-ink shadow-[0_35px_80px_-35px_rgba(0,0,0,0.75)] sm:p-9 lg:p-10">
          {children}
        </div>
      </div>
    </section>
  )
}
