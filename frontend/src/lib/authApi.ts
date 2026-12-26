import type {
  AdminHealthResponse,
  AuthResponse,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types/auth'

/** Error de la API con el mensaje en español que devuelve el backend. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  accessToken?: string
}

async function parseError(response: Response): Promise<ApiError> {
  let message = 'Ocurrió un error inesperado. Inténtalo de nuevo.'

  try {
    const data = (await response.json()) as Record<string, unknown>

    if (typeof data.message === 'string') {
      message = data.message
    } else if (data.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors as Record<string, unknown>)
        .flat()
        .find((value): value is string => typeof value === 'string')

      if (firstError) message = firstError
    } else if (typeof data.detail === 'string') {
      message = data.detail
    } else if (typeof data.title === 'string') {
      message = data.title
    }
  } catch {
    // La respuesta no era JSON: se conserva el mensaje genérico.
  }

  return new ApiError(response.status, message)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`
  }

  let response: Response

  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.')
  }

  if (!response.ok) {
    throw await parseError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export function register(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', { method: 'POST', body: payload })
}

export function login(payload: LoginPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', { method: 'POST', body: payload })
}

let refreshInFlight: Promise<AuthResponse | null> | null = null

/**
 * Renueva la sesión con la cookie HttpOnly. Si dos partes de la SPA lo piden a la vez
 * (por ejemplo, StrictMode al montar), comparten la misma petición para no rotar dos veces la cookie.
 * Un visitante sin cookie recibe 204 y se representa como `null` (no hay sesión).
 */
export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = request<AuthResponse | null>('/api/auth/refresh', { method: 'POST' })
      .then((session) => session ?? null)
      .finally(() => {
        refreshInFlight = null
      })
  }

  return refreshInFlight
}

export async function logout(): Promise<void> {
  await request<void>('/api/auth/logout', { method: 'POST' })
}

export function forgotPassword(email: string): Promise<{ message: string }> {
  return request<{ message: string }>('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  return request<void>('/api/auth/reset-password', { method: 'POST', body: payload })
}

export function getProfile(accessToken: string): Promise<UserProfile> {
  return request<UserProfile>('/api/profile', { accessToken })
}

export function updateProfile(accessToken: string, payload: UpdateProfilePayload): Promise<UserProfile> {
  return request<UserProfile>('/api/profile', { method: 'PUT', body: payload, accessToken })
}

export function changePassword(accessToken: string, payload: ChangePasswordPayload): Promise<void> {
  return request<void>('/api/profile/change-password', {
    method: 'POST',
    body: payload,
    accessToken,
  })
}

export function getAdminHealth(accessToken: string): Promise<AdminHealthResponse> {
  return request<AdminHealthResponse>('/api/admin/health', { accessToken })
}
