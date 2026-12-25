import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { AuthLoading } from '../components/auth/AuthLoading'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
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
    return <Navigate to={homePathForRole(user.role)} replace />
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
    <>
      <AuthHero
        eyebrow="Acceso a tu cuenta"
        title={
          <>
            Nos alegra verte{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">
              de nuevo
            </em>
          </>
        }
        description="Entra para revisar tus datos, tus reservas y seguir tu proceso de recuperación."
      />

      <AuthCard>
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
            Iniciar sesión
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
            Bienvenido a Temple
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            Ingresa con tu correo y contraseña.
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {flash?.notice && <FormAlert tone="success">{flash.notice}</FormAlert>}
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <TextField
            id="login-email"
            label="Correo electrónico"
            type="email"
            name="email"
            autoComplete="username"
            placeholder="tucorreo@ejemplo.com"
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
            placeholder="Tu contraseña"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setFieldErrors((previous) => ({ ...previous, password: undefined }))
            }}
            error={fieldErrors.password}
            required
          />

          <div className="flex justify-end">
            <Link
              to="/recuperar-password"
              className="text-sm font-bold text-ink underline decoration-aqua decoration-2 underline-offset-4 transition hover:text-ink/70"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
            {submitting ? 'Ingresando…' : 'Ingresar'}
            <ButtonIcon>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </ButtonIcon>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/65">
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="font-bold text-ink underline decoration-aqua decoration-2 underline-offset-4 transition hover:text-ink/70">
            Crear una cuenta
          </Link>
        </p>
      </AuthCard>
    </>
  )
}
