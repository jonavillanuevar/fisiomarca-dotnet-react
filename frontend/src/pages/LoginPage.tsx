import { ArrowRight, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { AuthLoading } from '../components/auth/AuthLoading'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
import { useAuth } from '../context/auth-context'
import {
  clearAuthFlash,
  DEMO_ACCOUNTS,
  homePathForRole,
  readAuthFlash,
  type AuthFlash,
} from '../lib/auth'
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

  function fillDemoAccount(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setFieldErrors({})
    setFormError(null)
  }

  return (
    <>
      <AuthHero
        eyebrow="Acceso a tu cuenta"
        title={
          <>
            Nos alegra verte{' '}
            <em className="block font-display text-[1.1em] font-normal italic leading-[0.95] tracking-[-0.01em] text-aqua">
              de nuevo
            </em>
          </>
        }
        description="Entra para revisar tus datos, tus reservas y seguir tu proceso de recuperación."
      />

      <AuthCard>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ocean">Iniciar sesión</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            Bienvenido a FisioMarca
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/60">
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
              className="text-sm font-bold text-ocean transition hover:text-primary"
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

        <p className="mt-6 text-center text-sm text-ink/60">
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="font-bold text-ocean transition hover:text-primary">
            Crear una cuenta
          </Link>
        </p>

        <div className="mt-7 rounded-2xl border border-ink/[0.08] bg-mist/70 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-[-0.01em] text-ink">Cuentas demo</p>
              <p className="mt-1 text-xs leading-relaxed text-ink/60">
                Datos ficticios para probar la aplicación. Pulsa una cuenta para completar el
                formulario.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                onClick={() => fillDemoAccount(account.email, account.password)}
                aria-label={`Usar cuenta demo ${account.label}`}
                className="group rounded-xl border border-ink/10 bg-white p-3 text-left transition hover:border-ocean/40 hover:shadow-[3px_3px_0_0_#c7d9e1]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ocean">
                    {account.role === 'Admin' ? (
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {account.label}
                  </span>
                  <span className="rounded-lg bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-aqua transition group-hover:bg-ocean group-hover:text-white">
                    Usar
                  </span>
                </span>
                <span className="mt-2 block truncate font-mono text-[11px] text-ink/65">
                  {account.email}
                </span>
                <span className="block font-mono text-[11px] text-ink/45">{account.password}</span>
                <span className="mt-1.5 block text-[11px] leading-snug text-ink/50">
                  {account.description}
                </span>
              </button>
            ))}
          </div>
        </div>
      </AuthCard>
    </>
  )
}
