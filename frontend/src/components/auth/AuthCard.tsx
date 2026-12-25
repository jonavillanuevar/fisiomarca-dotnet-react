import type { ReactNode } from 'react'

interface AuthCardProps {
  children: ReactNode
  wide?: boolean
}

/** Tarjeta clara que se superpone a la portada oscura de las páginas de cuenta. */
export function AuthCard({ children, wide = false }: AuthCardProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
      <div
        className={`relative z-10 -mt-20 rounded-[3px] border border-ink/20 bg-white p-6 shadow-[5px_5px_0_0_#07131c] sm:p-8 lg:-mt-24 lg:p-10 ${
          wide ? 'mx-auto max-w-5xl' : 'mx-auto max-w-xl'
        }`}
      >
        {children}
      </div>
    </div>
  )
}
