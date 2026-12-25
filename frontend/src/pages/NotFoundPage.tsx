import { ArrowLeft, ArrowRight, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonIcon } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'

export function NotFoundPage() {
  return (
    <section className="relative isolate flex min-h-[88vh] items-center overflow-hidden bg-night text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-grid-dark absolute inset-0" />
        <div className="absolute -left-28 -top-32 h-[30rem] w-[30rem] rounded-full bg-aqua/[0.07]" />
        <div className="absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full border-[44px] border-coral/20" />
        <div className="absolute right-[22%] top-24 hidden h-28 w-28 rotate-12 rounded-[2rem] bg-primary/50 lg:block" />
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center font-display text-[42vw] italic leading-none text-white/[0.045] lg:text-[30rem]"
      >
        404
      </p>

      <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center px-4 pb-20 pt-32 text-center sm:px-6 lg:pt-36">
        <Reveal className="w-full">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-aqua text-night shadow-[4px_4px_0_0_#0c7e96]">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-aqua">
            Error 404
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
            No encontramos{' '}
            <span className="block font-display text-[1.12em] font-normal italic leading-[0.95] text-aqua">
              esta página
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-white/65 sm:text-lg">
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
            <Link to="/servicios" className="btn btn-glass btn-lg w-full sm:w-auto">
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
