import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthLoading } from '../components/auth/AuthLoading'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { useAuth } from '../context/auth-context'
import { clearAuthFlash, homePathForRole, readAuthFlash, type AuthFlash } from '../lib/auth'
import { ApiError } from '../lib/authApi'

interface LoginLocationState {
  notice?: string
  email?: string
  from?: string
}

export function LoginPage() {
  const { status, user, login } = useAuth()
  const location = useLocation()
  const locationState = location.state as LoginLocationState | null

  const [flash] = useState<AuthFlash | null>(() => {
    if (locationState?.notice) {
      return { notice: locationState.notice, email: locationState.email }
    }

    return readAuthFlash()
  })

  const [email, setEmail] = useState(flash?.email ?? '')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (flash) clearAuthFlash()
  }, [flash])

  if (status === 'loading') {
    return <AuthLoading />
  }

  if (status === 'authenticated' && user) {
    const from =
      locationState?.from &&
      locationState.from.startsWith('/') &&
      !locationState.from.startsWith('//')
        ? locationState.from
        : null

    return <Navigate to={from ?? homePathForRole(user.role)} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanEmail = email.trim()
    const errors: { email?: string; password?: string } = {}

    if (!cleanEmail) {
      errors.email = 'Ingresa tu correo electrónico.'
    } else if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      errors.email = 'Ingresa un correo electrónico válido.'
    }

    if (!password) {
      errors.password = 'Ingresa tu contraseña.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setFormError(null)

    try {
      await login({ email: cleanEmail, password })
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No se pudo iniciar sesión. Inténtalo de nuevo.')
      setSubmitting(false)
    }
  }

  return (
    <AuthCard>
      <span className="v2-eyebrow text-electric">Acceso a tu cuenta</span>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">Iniciar sesión</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Entra para revisar tus datos, tus reservas y seguir tu proceso de recuperación.
      </p>

      <div className="mt-5 space-y-3">
        {flash?.notice && <FormAlert tone="success">{flash.notice}</FormAlert>}
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          id="login-email"
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="username"
          placeholder="Ingresa tu correo"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setFieldErrors((previous) => ({ ...previous, email: undefined }))
          }}
          error={fieldErrors.email}
          required
        />

        <TextField
          id="login-password"
          label="Contraseña"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Ingresa tu contraseña"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setFieldErrors((previous) => ({ ...previous, password: undefined }))
          }}
          error={fieldErrors.password}
          required
        />

        <div className="flex justify-end">
          <Link to="/recuperar-password" className="text-sm font-bold text-electric transition hover:text-electric-dark">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <button type="submit" disabled={submitting} className="v2-btn v2-btn-blue w-full sm:w-auto">
            {submitting ? 'Ingresando…' : 'Ingresar'}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <Link
            to="/registro"
            state={locationState?.from ? { from: locationState.from } : undefined}
            className="v2-btn v2-btn-outline-dark w-full sm:w-auto"
          >
            Crear cuenta
          </Link>
        </div>
      </form>
    </AuthCard>
  )
}
