import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ApiError, forgotPassword } from '../lib/authApi'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [sentMessage, setSentMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanEmail = email.trim()

    if (!cleanEmail) {
      setFieldError('Ingresa tu correo electrónico.')
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setFieldError('Ingresa un correo electrónico válido.')
      return
    }

    setFieldError(undefined)
    setFormError(null)
    setSubmitting(true)

    try {
      const response = await forgotPassword(cleanEmail)
      setSentMessage(response.message)
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : 'No se pudo enviar la solicitud. Inténtalo de nuevo.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function tryAnotherEmail() {
    setSentMessage(null)
    setFormError(null)
    setEmail('')
  }

  return (
    <AuthCard>
      {sentMessage ? (
        <>
          <h2 className="auth-title">Revisa tu correo</h2>
          <FormAlert tone="success">{sentMessage}</FormAlert>
          <p className="mt-4 text-[#64748b]">
            El enlace vence en 2 horas y solo se puede usar una vez. Si no lo encuentras, revisa
            tu carpeta de spam o correo no deseado.
          </p>
          <div className="auth-actions mt-5">
            <Link to="/login" className="btn btn-fm-primary">
              Volver a iniciar sesión
            </Link>
            <button type="button" onClick={tryAnotherEmail} className="btn btn-fm-outline">
              Probar con otro correo
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className="auth-title">Recuperar contraseña</h2>
          <p className="mb-4 text-[#64748b]">
            Ingresa el correo con el que creaste tu cuenta y te enviaremos un enlace para crear una
            contraseña nueva.
          </p>

          {formError && (
            <div className="mb-4">
              <FormAlert tone="error">{formError}</FormAlert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <TextField
              id="forgot-email"
              label="Correo electrónico"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Ingresa tu correo"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setFieldError(undefined)
              }}
              error={fieldError}
              required
            />

            <div className="auth-actions pt-1">
              <button type="submit" disabled={submitting} className="btn btn-fm-primary">
                {submitting ? 'Enviando…' : 'Enviar enlace'}
              </button>
              <Link to="/login" className="btn btn-fm-outline">
                Volver a iniciar sesión
              </Link>
            </div>
          </form>
        </>
      )}
    </AuthCard>
  )
}
