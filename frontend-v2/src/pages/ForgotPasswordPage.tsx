import { ArrowUpRight } from 'lucide-react'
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
          <span className="v2-eyebrow text-electric">Recuperar acceso</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">Revisa tu correo</h2>
          <div className="mt-5">
            <FormAlert tone="success">{sentMessage}</FormAlert>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            El enlace vence en 2 horas y solo se puede usar una vez. Si no lo encuentras, revisa tu
            carpeta de spam o correo no deseado.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link to="/login" className="v2-btn v2-btn-blue">
              Volver a iniciar sesión
            </Link>
            <button type="button" onClick={tryAnotherEmail} className="v2-btn v2-btn-outline-dark">
              Probar con otro correo
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="v2-eyebrow text-electric">Recuperar acceso</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">
            Recuperar contraseña
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Ingresa el correo con el que creaste tu cuenta y te enviaremos un enlace para crear una
            contraseña nueva.
          </p>

          {formError && (
            <div className="mt-5">
              <FormAlert tone="error">{formError}</FormAlert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <button type="submit" disabled={submitting} className="v2-btn v2-btn-blue">
                {submitting ? 'Enviando…' : 'Enviar enlace'}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link to="/login" className="v2-btn v2-btn-outline-dark">
                Volver a iniciar sesión
              </Link>
            </div>
          </form>
        </>
      )}
    </AuthCard>
  )
}
