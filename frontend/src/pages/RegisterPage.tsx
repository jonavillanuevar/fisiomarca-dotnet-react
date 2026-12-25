import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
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
    <AuthCard>
      <h2 className="auth-title">Crear cuenta</h2>

      {formError && (
        <div className="mb-4">
          <FormAlert tone="error">{formError}</FormAlert>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          id="register-full-name"
          label="Nombre completo"
          name="fullName"
          autoComplete="name"
          placeholder="Ingresa tu nombre completo"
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
          placeholder="Ingresa tu correo"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="register-password"
            label="Contraseña"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Ingresa tu contraseña"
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
            placeholder="Repite tu contraseña"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              clearFieldError('confirmPassword')
            }}
            error={fieldErrors.confirmPassword}
            required
          />
        </div>

        <p className="fm-field-hint">{PASSWORD_HINT}</p>

        <div className="auth-actions pt-1">
          <button type="submit" disabled={submitting} className="btn btn-fm-primary">
            {submitting ? 'Creando cuenta…' : 'Registrarme'}
          </button>
          <Link to="/login" className="btn btn-fm-outline">
            Volver a iniciar sesión
          </Link>
        </div>
      </form>
    </AuthCard>
  )
}
