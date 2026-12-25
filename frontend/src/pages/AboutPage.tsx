import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

const values = [
  {
    icon: '/images/nosotros/valores.webp',
    title: 'Valores',
    text: 'Empatía, ética, excelencia y trabajo en equipo.',
  },
  {
    icon: '/images/nosotros/vision.webp',
    title: 'Visión',
    text: 'Ser referencia en rehabilitación física en el Perú.',
  },
  {
    icon: '/images/nosotros/mision.webp',
    title: 'Misión',
    text: 'Brindar terapias efectivas y seguras con atención cálida y profesional.',
  },
]

const sedes = [
  'Ventanilla',
  'Miraflores',
  'Surco',
  'Los Olivos',
  'San Miguel',
  'Callao - Minka',
]

const sedeImages = [
  {
    src: '/images/sedes/recepcion.webp',
    alt: 'Recepción sede FisioMarca',
  },
  {
    src: '/images/sedes/espera.webp',
    alt: 'Sala de espera sede FisioMarca',
  },
  {
    src: '/images/sedes/camilla.webp',
    alt: 'Área de camillas sede FisioMarca',
  },
]

export function AboutPage() {
  const [sedeIndex, setSedeIndex] = useState(0)

  const prevSede = () =>
    setSedeIndex((index) => (index - 1 + sedeImages.length) % sedeImages.length)
  const nextSede = () => setSedeIndex((index) => (index + 1) % sedeImages.length)

  return (
    <>
      <section className="about-hero">
        <div className="about-hero-overlay">
          <div className="about-hero-content text-center mx-auto">
            <h1>Nosotros</h1>
            <p>
              En FisioMarca ayudamos a recuperar movilidad, aliviar dolor y mejorar calidad de vida
              con terapias personalizadas y atención humana.
            </p>
          </div>
        </div>
      </section>

      <section className="about-intro">
        <div className="grid items-center justify-center gap-6 lg:grid-cols-2">
          <div>
            <h2 className="mb-3 text-center">¿Quiénes somos?</h2>
            <p className="about-intro-text">
              En FisioMarca somos un centro especializado en fisioterapia y rehabilitación
              integral, enfocado en ayudarte a recuperar tu movilidad, disminuir el dolor y
              mejorar tu calidad de vida. Combinamos evaluación clínica personalizada, tratamientos
              basados en evidencia y un acompañamiento cercano en cada etapa de tu proceso.
              Nuestro equipo trabaja con calidez humana, compromiso y responsabilidad profesional
              para que cada paciente reciba una atención segura, efectiva y adaptada a sus
              necesidades.
            </p>
          </div>
          <div>
            <div className="about-intro-image-wrap">
              <img
                src="/images/nosotros/doc.webp"
                alt="Equipo FisioMarca"
                className="about-intro-image"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mb-12">
        <div className="grid gap-6 md:grid-cols-3">
          {values.map((value) => (
            <div key={value.title} className="fm-value-card">
              <img
                src={value.icon}
                alt={`${value.title} FisioMarca`}
                className="mvv-icon"
                loading="lazy"
                decoding="async"
              />
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="sedes-panel">
              <h2 className="sedes-title">Nuestras sedes</h2>
              <div className="sedes-list">
                {sedes.map((sede) => (
                  <div key={sede} className="sede-pill">
                    <span className="dot" aria-hidden="true" />
                    {sede}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="sedes-carousel">
              <img
                key={sedeImages[sedeIndex].src}
                src={sedeImages[sedeIndex].src}
                className="sedes-img"
                alt={sedeImages[sedeIndex].alt}
              />

              <button
                type="button"
                className="sedes-control prev"
                onClick={prevSede}
                aria-label="Imagen anterior de sede"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="sedes-control next"
                onClick={nextSede}
                aria-label="Imagen siguiente de sede"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="sedes-indicators">
                {sedeImages.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    className={index === sedeIndex ? 'active' : ''}
                    onClick={() => setSedeIndex(index)}
                    aria-label={`Ver imagen ${index + 1} de ${sedeImages.length}`}
                    aria-current={index === sedeIndex}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
