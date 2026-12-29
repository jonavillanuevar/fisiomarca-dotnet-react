import { ArrowUpRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthLoading } from '../components/auth/AuthLoading'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { useAuth } from '../context/auth-context'
import { homePathForRole, PASSWORD_HINT, validatePassword, validatePhone } from '../lib/auth'
import { ApiError } from '../lib/authApi'

type RegisterField = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword'

export function RegisterPage() {
  const { status, user, register } = useAuth()
  const location = useLocation()
  const locationState = location.state as { from?: string } | null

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
    const from =
      locationState?.from &&
      locationState.from.startsWith('/') &&
      !locationState.from.startsWith('//')
        ? locationState.from
        : null

    return <Navigate to={from ?? homePathForRole(user.role)} replace />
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
    <AuthCard>
      <span className="v2-eyebrow text-electric">Registro de cliente</span>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">Crea tu cuenta</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Completa tus datos. Al terminar entrarás directamente a la web para reservar tu cita.
      </p>

      {formError && (
        <div className="mt-5">
          <FormAlert tone="error">{formError}</FormAlert>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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

        <div className="grid gap-4 sm:grid-cols-2">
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
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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

        <p className="v2-field-hint">{PASSWORD_HINT}</p>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <button type="submit" disabled={submitting} className="v2-btn v2-btn-blue w-full sm:w-auto">
            {submitting ? 'Creando cuenta…' : 'Crear mi cuenta'}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <Link to="/login" className="v2-btn v2-btn-outline-dark w-full sm:w-auto">
            Volver a iniciar sesión
          </Link>
        </div>
      </form>
    </AuthCard>
  )
}
