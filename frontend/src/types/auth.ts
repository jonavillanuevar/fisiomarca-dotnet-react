export type UserRole = 'Admin' | 'Cliente'

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phone: string | null
  role: UserRole
}

export interface AuthResponse {
  accessToken: string
  expiresAtUtc: string
  user: UserProfile
}

export interface RegisterPayload {
  fullName: string
  email: string
  phone: string | null
  password: string
  confirmPassword: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ResetPasswordPayload {
  email: string
  token: string
  newPassword: string
  confirmPassword: string
}

export interface UpdateProfilePayload {
  fullName: string
  phone: string | null
}

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface AdminHealthResponse {
  status: string
  scope: string
  email: string | null
}
