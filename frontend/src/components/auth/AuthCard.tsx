import type { ReactNode } from 'react'

interface AuthCardProps {
  children: ReactNode
  wide?: boolean
}

/** Tarjeta blanca centrada, como las tarjetas de login/registro del proyecto original. */
export function AuthCard({ children, wide = false }: AuthCardProps) {
  return (
    <div className="fm-auth-page">
      <div className={`mx-auto w-full ${wide ? 'max-w-[780px]' : 'max-w-[540px]'}`}>
        <div className="auth-card">
          <div className="p-5 sm:p-6 md:p-10">{children}</div>
        </div>
      </div>
    </div>
  )
}
