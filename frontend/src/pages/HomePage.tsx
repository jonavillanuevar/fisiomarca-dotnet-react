import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { getCategories } from '../lib/api'
import { useApi } from '../lib/useApi'

const stories = [
  {
    name: 'Marisol O.',
    image: '/images/stories/historia1.webp',
    text: 'Llegué con dolor lumbar constante. Con el tratamiento personalizado en FisioMarca, volví a caminar sin molestias y retomé mis actividades.',
  },
  {
    name: 'Víctor P.',
    image: '/images/stories/historia2.webp',
    text: 'Después de mi lesión de rodilla, pensé que no volvería al deporte. Hoy ya entreno con seguridad gracias al acompañamiento del equipo.',
  },
  {
    name: 'Jenny R.',
    image: '/images/stories/historia3.webp',
    text: 'La atención fue humana y profesional. Mejoré mi movilidad cervical y reduje el dolor en pocas semanas.',
  },
  {
    name: 'Carlos M.',
    image: '/images/stories/historia4.webp',
    text: 'En postoperatorio me ayudaron a recuperar fuerza y confianza para volver a mi rutina.',
  },
  {
    name: 'Lucía A.',
    image: '/images/stories/historia5.webp',
    text: 'Con las sesiones de descarga muscular mejoré el descanso y bajó mi tensión en espalda.',
  },
  {
    name: 'Renato C.',
    image: '/images/stories/historia6.webp',
    text: 'Excelente evaluación y seguimiento. Sentí avances reales desde las primeras sesiones.',
  },
]

const STORIES_PER_PAGE = 3

export function HomePage() {
  const { status, user } = useAuth()
  const categories = useApi((signal) => getCategories(signal), [])
  const [storyPage, setStoryPage] = useState(0)

  const isAuthenticated = status === 'authenticated' && user !== null
  const totalPages = Math.ceil(stories.length / STORIES_PER_PAGE)
  const visibleStories = stories.slice(
    storyPage * STORIES_PER_PAGE,
    storyPage * STORIES_PER_PAGE + STORIES_PER_PAGE,
  )

  const prevStories = () =>
    setStoryPage((page) => (page - 1 + totalPages) % totalPages)
  const nextStories = () => setStoryPage((page) => (page + 1) % totalPages)

  return (
    <>
      {/* Portada */}
      <section className="hero hero-home mb-5">
        <div className="hero-overlay">
          <div className="hero-content text-end ms-auto">
            <span className="hero-badge">Centro de fisioterapia integral</span>
            <h1>
              Recupera tu movimiento,
              <br />
              vuelve a sentirte bien
            </h1>
            <Link
              className="btn btn-main btn-lg"
              to={isAuthenticated ? '/servicios' : '/login'}
            >
              Reservar cita
            </Link>
          </div>
        </div>
      </section>

      {/* Historias de recuperación */}
      <section className="stories-section mb-5">
        <h2 className="stories-title text-center mb-4">
          Historias de recuperación y bienestar
        </h2>

        <div className="relative">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleStories.map((story) => (
              <article key={story.name} className="story-card">
                <div className="story-avatar-wrap">
                  <img
                    src={story.image}
                    className="story-avatar"
                    alt={story.name}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <h3 className="story-name">{story.name}</h3>
                <p className="story-text">“{story.text}”</p>
              </article>
            ))}
          </div>

          <button
            type="button"
            className="stories-control prev"
            onClick={prevStories}
            aria-label="Historias anteriores"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="stories-control next"
            onClick={nextStories}
            aria-label="Historias siguientes"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Categorías */}
      <section className="fm-categories-section mb-5">
        <div className="fm-categories-header">
          <h2 className="fm-categories-title m-0">Categorías</h2>
          <Link to="/servicios" className="btn btn-outline-dark fm-cat-topbtn">
            Ver todos
          </Link>
        </div>

        {categories.loading && !categories.data ? (
          <div className="fm-categories-track" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="fm-category-skeleton" />
            ))}
          </div>
        ) : categories.error ? (
          <div className="svc-empty flex flex-wrap items-center justify-between gap-3">
            <span>{categories.error}</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={categories.reload}>
              Reintentar
            </button>
          </div>
        ) : (
          <div className="fm-categories-track">
            {categories.data?.map((category) => (
              <article key={category.id} className="fm-category-card">
                <div className="fm-category-imgwrap">
                  {category.imageUrl ? (
                    <img
                      src={category.imageUrl}
                      alt={category.name}
                      className="fm-category-img"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="fm-category-img bg-[#1d2b42]" />
                  )}
                </div>
                <div className="fm-category-body">
                  <h3 className="fm-category-name">{category.name}</h3>
                  <p className="fm-category-desc">
                    {category.description ?? 'Tratamientos especializados para tu recuperación.'}
                  </p>
                  <Link
                    to={`/servicios?categoria=${category.id}`}
                    className="btn btn-primary w-100 fm-category-btn"
                  >
                    Ver más
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
