import { useEffect, useState } from 'react'
import './App.css'

type ApiStatus = 'loading' | 'connected' | 'error'

type HealthResponse = {
  status: string
  service: string
}

/**
 * Página provisional de la Fase 0.
 * Además de presentar la nueva versión, comprueba que la web puede hablar con la API
 * (llamando a /api/health, que en Docker pasa por el proxy de nginx).
 */
function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('loading')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: HealthResponse) => {
        setApiStatus(data.status === 'ok' ? 'connected' : 'error')
      })
      .catch(() => setApiStatus('error'))
  }, [])

  const statusLabel: Record<ApiStatus, string> = {
    loading: 'Comprobando conexión con la API…',
    connected: 'API conectada',
    error: 'API sin conexión',
  }

  return (
    <main className="hero">
      <div className="hero__glow" aria-hidden="true" />

      <section className="hero__card">
        <p className="hero__eyebrow">FisioMarca · Nueva plataforma</p>
        <h1 className="hero__title">
          Estamos construyendo la <span>nueva versión</span>.
        </h1>
        <p className="hero__text">
          Una API REST en .NET 10 y una nueva experiencia en React. Muy pronto podrás reservar
          tus citas y gestionar la clínica desde aquí.
        </p>
        <p className={`status status--${apiStatus}`} role="status">
          <span className="status__dot" aria-hidden="true" />
          {statusLabel[apiStatus]}
        </p>
      </section>
    </main>
  )
}

export default App
