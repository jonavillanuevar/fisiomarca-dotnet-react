import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../lib/authApi'
import { ApiError } from '../lib/authApi'
import type { AuthResponse, LoginPayload, RegisterPayload, UserProfile } from '../types/auth'
import { AuthContext, type AuthStatus } from './auth-context'

/**
 * Mantiene la sesión en memoria (nunca en localStorage): el access token vive solo en el estado
 * de React y el refresh token viaja en una cookie HttpOnly que el navegador envía a /api/auth.
 * Al recargar la página se intenta renovar la sesión una vez; si falla, queda como anónimo.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  const applySession = useCallback((session: AuthResponse) => {
    setUser(session.user)
    setAccessToken(session.accessToken)
    setStatus('authenticated')
  }, [])

  const clearSession = useCallback(() => {
    setUser(null)
    setAccessToken(null)
    setStatus('anonymous')
  }, [])

  useEffect(() => {
    let active = true

    authApi
      .refreshSession()
      .then((session) => {
        if (!active) return
        if (session) applySession(session)
        else clearSession()
      })
      .catch(() => {
        if (active) clearSession()
      })

    return () => {
      active = false
    }
  }, [applySession, clearSession])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const session = await authApi.login(payload)
      applySession(session)
      return session
    },
    [applySession],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const session = await authApi.register(payload)
      applySession(session)
      return session
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Aunque falle la red, la sesión local se cierra igualmente.
    } finally {
      clearSession()
    }
  }, [clearSession])

  const refresh = useCallback(async () => {
    try {
      const session = await authApi.refreshSession()
      if (!session) {
        clearSession()
        return null
      }

      applySession(session)
      return session.accessToken
    } catch {
      clearSession()
      return null
    }
  }, [applySession, clearSession])

  const withAuth = useCallback(
    async <T,>(requestWithToken: (token: string) => Promise<T>): Promise<T> => {
      if (!accessToken) {
        throw new ApiError(401, 'Tu sesión ha vencido. Inicia sesión nuevamente.')
      }

      try {
        return await requestWithToken(accessToken)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          const freshToken = await refresh()
          if (freshToken) {
            return requestWithToken(freshToken)
          }
        }

        throw error
      }
    },
    [accessToken, refresh],
  )

  const updateUser = useCallback((updated: UserProfile) => setUser(updated), [])

  const value = useMemo(
    () => ({
      user,
      accessToken,
      status,
      login,
      register,
      logout,
      refresh,
      withAuth,
      updateUser,
      clearSession,
    }),
    [user, accessToken, status, login, register, logout, refresh, withAuth, updateUser, clearSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
