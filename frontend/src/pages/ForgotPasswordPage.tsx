import { ArrowLeft, ArrowRight, MailCheck, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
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
    <>
      <AuthHero
        eyebrow="Recuperar acceso"
        title={
          <>
            ¿Olvidaste tu{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">contraseña?</em>
          </>
        }
        description="Escribe tu correo y, si tienes una cuenta, te enviaremos un enlace para crear una contraseña nueva."
      />

      <AuthCard>
        {sentMessage ? (
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-aqua text-ink shadow-[4px_4px_0_0_#07131c]">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Revisa tu correo
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
              Enlace enviado
            </h2>
            <div className="mt-5">
              <FormAlert tone="success">{sentMessage}</FormAlert>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-ink/65">
              El enlace vence en 2 horas y solo se puede usar una vez. Si no lo encuentras, revisa
              tu carpeta de spam o correo no deseado.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <Link to="/login" className="btn btn-primary btn-lg w-full justify-center">
                Volver a iniciar sesión
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
              <button type="button" onClick={tryAnotherEmail} className="btn btn-outline btn-sm w-full justify-center">
                <ButtonIcon>
                  <ArrowLeft className="h-4 w-4" />
                </ButtonIcon>
                Probar con otro correo
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Recuperar contraseña
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
              Te enviaremos un enlace
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              Ingresa el correo con el que creaste tu cuenta.
            </p>

            {formError && (
              <div className="mt-6">
                <FormAlert tone="error">{formError}</FormAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <TextField
                id="forgot-email"
                label="Correo electrónico"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setFieldError(undefined)
                }}
                error={fieldError}
                required
              />

              <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
                {submitting ? 'Enviando…' : 'Enviar enlace'}
                <ButtonIcon>
                  <Send className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink/65">
              <Link to="/login" className="font-bold text-ink underline decoration-aqua decoration-2 underline-offset-4 transition hover:text-ink/70">
                Volver a iniciar sesión
              </Link>
            </p>
          </div>
        )}
      </AuthCard>
    </>
  )
}
