import { createContext, useContext } from 'react'
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  UserProfile,
} from '../types/auth'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  user: UserProfile | null
  accessToken: string | null
  status: AuthStatus
  login: (payload: LoginPayload) => Promise<AuthResponse>
  register: (payload: RegisterPayload) => Promise<AuthResponse>
  logout: () => Promise<void>
  refresh: () => Promise<string | null>
  withAuth: <T>(request: (token: string) => Promise<T>) => Promise<T>
  updateUser: (user: UserProfile) => void
  clearSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.')
  }

  return context
}
