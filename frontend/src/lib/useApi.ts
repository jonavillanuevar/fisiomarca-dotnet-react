import { useCallback, useEffect, useState } from 'react'
import type { DependencyList } from 'react'

interface ApiState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

/**
 * Hook pequeño para llamadas GET a la API con estados de carga y error.
 * - Cancela la petición anterior si cambian las dependencias (evita respuestas fuera de orden).
 * - Conserva los datos previos mientras recarga, para que la lista no parpadee al filtrar.
 * - `reload` permite reintentar tras un error.
 */
export function useApi<T>(load: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    error: null,
    loading: true,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    // Marca la carga al iniciar cada petición (es un efecto de sincronización con la API).
    // oxlint-disable-next-line react/set-state-in-effect
    setState((previous) => ({ ...previous, loading: true, error: null }))

    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, error: null, loading: false })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setState({
          data: null,
          error: error instanceof Error ? error.message : 'Ocurrió un error inesperado.',
          loading: false,
        })
      })

    return () => controller.abort()
    // Las dependencias reales las decide quien usa el hook (por ejemplo, los filtros).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  return { ...state, reload }
}
