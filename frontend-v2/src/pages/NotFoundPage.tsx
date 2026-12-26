import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="relative flex min-h-[80vh] items-center overflow-hidden bg-navy px-4 pb-20 pt-36 text-white sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-16 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
      />
      <div className="v2-container relative">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[7rem] font-extrabold leading-none tracking-[-0.06em] text-electric-soft sm:text-[10rem]">
            404
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            No encontramos esta página.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-white/70">
            Puede que el enlace haya cambiado o que la página ya no exista. Vuelve al inicio o
            revisa nuestros servicios.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/" className="v2-btn v2-btn-white">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al inicio
            </Link>
            <Link to="/servicios" className="v2-btn v2-btn-outline-light">
              Ver servicios
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
