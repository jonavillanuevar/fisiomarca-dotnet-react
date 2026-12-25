import { ArrowLeft, ArrowRight, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonIcon } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'

export function NotFoundPage() {
  return (
    <section className="relative isolate flex min-h-[88vh] items-center overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -left-20 bottom-0 h-56 w-56 bg-aqua/[0.06]" />
        <div className="absolute -right-10 top-10 h-44 w-44 border border-aqua/25" />
        <div className="absolute right-24 top-24 hidden h-12 w-12 bg-aqua/80 lg:block" />
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center font-display text-[42vw] font-extrabold uppercase leading-none text-paper/[0.05] [font-stretch:82%] lg:text-[30rem]"
      >
        404
      </p>

      <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center px-4 pb-20 pt-32 text-center sm:px-6 lg:pt-36">
        <Reveal className="w-full">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-[2px] bg-aqua text-ink shadow-[4px_4px_0_0_#f4f1ea]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-7 inline-flex items-center gap-2 rounded-[2px] border border-paper/20 px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua">
            Error 404
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold uppercase leading-[0.9] tracking-[-0.05em] text-paper [font-stretch:82%] sm:text-5xl lg:text-6xl">
            No encontramos{' '}
            <span className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] leading-[0.95] text-ink">
              esta página
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-[15px] leading-[1.7] text-paper/65 sm:text-base">
            Puede que el enlace haya cambiado o que la página ya no exista. Te invitamos a volver
            al inicio o revisar nuestros servicios.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/" className="btn btn-primary btn-lg btn-icon-left w-full sm:w-auto">
              <ButtonIcon>
                <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
              </ButtonIcon>
              Volver al inicio
            </Link>
            <Link to="/servicios" className="btn btn-on-dark btn-lg w-full sm:w-auto">
              Ver servicios
              <ButtonIcon>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </ButtonIcon>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
