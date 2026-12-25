import { ArrowRight, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { AuthLoading } from '../components/auth/AuthLoading'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
import { useAuth } from '../context/auth-context'
import { homePathForRole, PASSWORD_HINT, validatePassword, validatePhone } from '../lib/auth'
import { ApiError } from '../lib/authApi'

type RegisterField = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword'

export function RegisterPage() {
  const { status, user, register } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'loading') {
    return <AuthLoading />
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  function clearFieldError(field: RegisterField) {
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = fullName.trim()
    const cleanEmail = email.trim()
    const errors: Partial<Record<RegisterField, string>> = {}

    if (!cleanName) {
      errors.fullName = 'Ingresa tu nombre completo.'
    }

    if (!cleanEmail) {
      errors.email = 'Ingresa tu correo electrónico.'
    } else if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      errors.email = 'Ingresa un correo electrónico válido.'
    }

    const phoneError = validatePhone(phone)
    if (phoneError) {
      errors.phone = phoneError
    }

    const passwordError = validatePassword(password)
    if (passwordError) {
      errors.password = passwordError
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Las contraseñas no coinciden.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setFormError(null)

    try {
      await register({
        fullName: cleanName,
        email: cleanEmail,
        phone: phone.trim() || null,
        password,
        confirmPassword,
      })
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No se pudo crear la cuenta. Inténtalo de nuevo.')
      setSubmitting(false)
    }
  }

  return (
    <>
      <AuthHero
        eyebrow="Crear cuenta"
        title={
          <>
            Da el primer paso a tu{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">
              bienestar
            </em>
          </>
        }
        description="Crea tu cuenta de cliente para reservar y gestionar tus citas en Temple. Solo te tomará un minuto."
      />

      <AuthCard>
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
            Registro de cliente
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
            Crea tu cuenta
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            Completa tus datos. Al terminar entrarás directamente a tu cuenta.
          </p>
        </div>

        {formError && (
          <div className="mt-6">
            <FormAlert tone="error">{formError}</FormAlert>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <TextField
            id="register-full-name"
            label="Nombre completo"
            name="fullName"
            autoComplete="name"
            placeholder="Ej.: Ana Pérez"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value)
              clearFieldError('fullName')
            }}
            error={fieldErrors.fullName}
            required
          />

          <TextField
            id="register-email"
            label="Correo electrónico"
            type="email"
            name="email"
            autoComplete="username"
            placeholder="tucorreo@ejemplo.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              clearFieldError('email')
            }}
            error={fieldErrors.email}
            required
          />

          <TextField
            id="register-phone"
            label="Teléfono (opcional)"
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="Ej.: 999 888 777"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              clearFieldError('phone')
            }}
            error={fieldErrors.phone}
            hint="Opcional. Se usará solo para armar enlaces de WhatsApp."
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="register-password"
              label="Contraseña"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Crea una contraseña segura"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                clearFieldError('password')
              }}
              error={fieldErrors.password}
              hint={PASSWORD_HINT}
              required
            />

            <TextField
              id="register-confirm-password"
              label="Confirmar contraseña"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                clearFieldError('confirmPassword')
              }}
              error={fieldErrors.confirmPassword}
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
            {submitting ? 'Creando cuenta…' : 'Crear mi cuenta'}
            <ButtonIcon>
              {submitting ? (
                <UserPlus className="h-4 w-4" strokeWidth={2.5} />
              ) : (
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              )}
            </ButtonIcon>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/65">
          ¿Ya tienes una cuenta?{' '}
          <Link to="/login" className="font-bold text-ink underline decoration-aqua decoration-2 underline-offset-4 transition hover:text-ink/70">
            Inicia sesión
          </Link>
        </p>
      </AuthCard>
    </>
  )
}
