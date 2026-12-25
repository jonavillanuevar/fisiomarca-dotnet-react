import type { UserRole } from '../types/auth'

/** Cuentas demo públicas (solo para probar la demo; también están en el README). */
export const DEMO_ACCOUNTS = [
  {
    role: 'Cliente',
    label: 'Cliente',
    email: 'cliente@demo.com',
    password: 'Cliente1234',
    description: 'Gestiona tu perfil y, muy pronto, tus reservas.',
  },
  {
    role: 'Admin',
    label: 'Administrador',
    email: 'admin@demo.com',
    password: 'Admin1234',
    description: 'Accede al panel de administración.',
  },
] as const satisfies ReadonlyArray<{
  role: UserRole
  label: string
  email: string
  password: string
  description: string
}>

export const PASSWORD_HINT =
  'Mínimo 8 caracteres, con al menos una mayúscula, una minúscula y un dígito.'

export interface AuthFlash {
  notice: string
  email?: string
}

const AUTH_FLASH_KEY = 'fisiomarca.auth.flash'

/**
 * Aviso breve para la pantalla de login (por ejemplo, tras cambiar la contraseña).
 * Se guarda en sessionStorage para que sobreviva a la redirección de la ruta protegida.
 */
export function storeAuthFlash(flash: AuthFlash) {
  try {
    sessionStorage.setItem(AUTH_FLASH_KEY, JSON.stringify(flash))
  } catch {
    // Sin sessionStorage (modo privado muy restrictivo) el aviso simplemente no se muestra.
  }
}

export function readAuthFlash(): AuthFlash | null {
  try {
    const raw = sessionStorage.getItem(AUTH_FLASH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown

    if (
      parsed &&
      typeof parsed === 'object' &&
      'notice' in parsed &&
      typeof (parsed as AuthFlash).notice === 'string'
    ) {
      return parsed as AuthFlash
    }

    return null
  } catch {
    return null
  }
}

export function clearAuthFlash() {
  try {
    sessionStorage.removeItem(AUTH_FLASH_KEY)
  } catch {
    // Nada que limpiar.
  }
}

/** A dónde entra cada rol después de iniciar sesión o registrarse. */
export function homePathForRole(role: UserRole): string {
  return role === 'Admin' ? '/admin' : '/mi-cuenta'
}

export function roleLabel(role: UserRole): string {
  return role === 'Admin' ? 'Administrador' : 'Cliente'
}

/** Devuelve el mensaje de error de la política de contraseña, o null si cumple. */
export function validatePassword(password: string): string | null {
  if (
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return `La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un dígito.`
  }

  return null
}

/** Validación local alineada con el backend: teléfono opcional, 6 a 15 dígitos. */
export function validatePhone(phone: string): string | null {
  const trimmed = phone.trim()
  if (!trimmed) return null

  if (trimmed.length > 30 || /[^0-9+\-()\s]/.test(trimmed)) {
    return 'El teléfono solo puede contener números, espacios, +, -, paréntesis.'
  }

  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 6 || digits.length > 15) {
    return 'Ingresa un teléfono válido (entre 6 y 15 dígitos).'
  }

  return null
}
