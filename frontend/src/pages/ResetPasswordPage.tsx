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
          <h2 className="auth-title">Enlace no válido</h2>
          <FormAlert tone="error">
            El enlace no contiene los datos necesarios para restablecer la contraseña. Solicita uno
            nuevo.
          </FormAlert>
          <div className="auth-actions mt-5">
            <Link to="/recuperar-password" className="btn btn-fm-primary">
              Solicitar un enlace nuevo
            </Link>
          </div>
        </>
      ) : completed ? (
        <>
          <h2 className="auth-title">Contraseña actualizada</h2>
          <FormAlert tone="success">
            Tu contraseña se actualizó correctamente. Cerramos tus sesiones anteriores por
            seguridad.
          </FormAlert>
          <div className="auth-actions mt-5">
            <Link
              to="/login"
              state={{
                notice: 'Tu contraseña se actualizó. Inicia sesión con tu nueva contraseña.',
                email,
              }}
              className="btn btn-fm-primary"
            >
              Iniciar sesión
            </Link>
          </div>
        </>
      ) : (
        <>
          <h2 className="auth-title">Restablecer contraseña</h2>
          <p className="mb-4 text-[#64748b]">
            La cuenta asociada es <strong className="font-bold text-[#0f172a]">{email}</strong>.
            Crea una contraseña nueva; al guardarla se cerrarán tus sesiones anteriores.
          </p>

          {formError && (
            <div className="mb-4">
              <FormAlert tone="error">{formError}</FormAlert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

            <p className="fm-field-hint">{PASSWORD_HINT}</p>

            <div className="auth-actions pt-1">
              <button type="submit" disabled={submitting} className="btn btn-fm-primary">
                {submitting ? 'Guardando…' : 'Guardar contraseña'}
              </button>
              <Link to="/recuperar-password" className="btn btn-fm-outline">
                Solicitar otro enlace
              </Link>
            </div>
          </form>
        </>
      )}
    </AuthCard>
  )
}
