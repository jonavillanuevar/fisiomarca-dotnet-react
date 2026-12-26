import { ArrowUpRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { PASSWORD_HINT, validatePassword } from '../lib/auth'
import { ApiError, resetPassword } from '../lib/authApi'

type ResetField = 'newPassword' | 'confirmPassword'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email')?.trim() ?? ''
  const token = searchParams.get('token')?.trim() ?? ''
  const hasValidLinkShape = Boolean(email && token)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ResetField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [completed, setCompleted] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Partial<Record<ResetField, string>> = {}
    const passwordError = validatePassword(newPassword)

    if (passwordError) {
      errors.newPassword = passwordError
    }

    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setFormError(null)

    try {
      await resetPassword({ email, token, newPassword, confirmPassword })
      setCompleted(true)
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo restablecer la contraseña. Solicita un enlace nuevo.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard>
      {!hasValidLinkShape ? (
        <>
          <span className="v2-eyebrow text-electric">Nueva contraseña</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">Enlace no válido</h2>
          <div className="mt-5">
            <FormAlert tone="error">
              El enlace no contiene los datos necesarios para restablecer la contraseña. Solicita
              uno nuevo.
            </FormAlert>
          </div>
          <div className="mt-6">
            <Link to="/recuperar-password" className="v2-btn v2-btn-blue">
              Solicitar un enlace nuevo
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </>
      ) : completed ? (
        <>
          <span className="v2-eyebrow text-electric">Nueva contraseña</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">
            Contraseña actualizada
          </h2>
          <div className="mt-5">
            <FormAlert tone="success">
              Tu contraseña se actualizó correctamente. Cerramos tus sesiones anteriores por
              seguridad.
            </FormAlert>
          </div>
          <div className="mt-6">
            <Link
              to="/login"
              state={{
                notice: 'Tu contraseña se actualizó. Inicia sesión con tu nueva contraseña.',
                email,
              }}
              className="v2-btn v2-btn-blue"
            >
              Iniciar sesión
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </>
      ) : (
        <>
          <span className="v2-eyebrow text-electric">Nueva contraseña</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-ink">
            Crea tu nueva contraseña
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            La cuenta asociada es <strong className="font-bold text-ink">{email}</strong>. Al
            guardarla se cerrarán tus sesiones anteriores por seguridad.
          </p>

          {formError && (
            <div className="mt-5">
              <FormAlert tone="error">{formError}</FormAlert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
            <TextField
              id="reset-password"
              label="Contraseña nueva"
              type="password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="Crea una contraseña segura"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                setFieldErrors((previous) => ({ ...previous, newPassword: undefined }))
              }}
              error={fieldErrors.newPassword}
              required
            />

            <TextField
              id="reset-confirm-password"
              label="Confirmar contraseña nueva"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setFieldErrors((previous) => ({ ...previous, confirmPassword: undefined }))
              }}
              error={fieldErrors.confirmPassword}
              required
            />

            <p className="v2-field-hint">{PASSWORD_HINT}</p>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <button type="submit" disabled={submitting} className="v2-btn v2-btn-blue">
                {submitting ? 'Guardando…' : 'Guardar contraseña'}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link to="/recuperar-password" className="v2-btn v2-btn-outline-dark">
                Solicitar otro enlace
              </Link>
            </div>
          </form>
        </>
      )}
    </AuthCard>
  )
}
