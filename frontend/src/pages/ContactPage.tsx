import { ContactBlock } from '../components/contact/ContactBlock'
import { Reveal } from '../components/ui/Reveal'

export function ContactPage() {
  return (
    <div className="bg-white">
      {/* Hero compacto */}
      <section className="relative overflow-hidden bg-navy pb-24 pt-36 text-white lg:pb-28 lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-electric/10 blur-3xl"
        />
        <div className="v2-container relative">
          <Reveal>
            <span className="v2-chip border border-white/20 bg-white/10 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
              Contacto
            </span>
            <h1 className="mt-6 max-w-4xl text-[2.5rem] font-extrabold leading-[1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Conversemos sobre
              <span className="block text-electric-soft">tu recuperación.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              Cuéntanos qué te pasa y te orientamos para elegir el servicio que mejor se adapte a
              tu caso. Te respondemos en horario de atención.
            </p>
          </Reveal>
        </div>
      </section>

      <ContactBlock />
    </div>
  )
}
