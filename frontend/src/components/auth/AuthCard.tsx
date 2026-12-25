import type { ReactNode } from 'react'

interface AuthCardProps {
  children: ReactNode
  wide?: boolean
}

/** Tarjeta blanca que se superpone a la portada oscura de las páginas de cuenta. */
export function AuthCard({ children, wide = false }: AuthCardProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
      <div
        className={`relative z-10 -mt-20 rounded-[2rem] border border-ink/[0.06] bg-white p-6 shadow-[0_40px_80px_-40px_rgba(7,24,38,0.35)] sm:p-8 lg:-mt-24 lg:p-10 ${
          wide ? 'mx-auto max-w-5xl' : 'mx-auto max-w-xl'
        }`}
      >
        {children}
      </div>
    </div>
  )
}
