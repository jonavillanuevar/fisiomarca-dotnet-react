import { ArrowRight, CheckCircle2, KeyRound, ShieldAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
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
    <>
      <AuthHero
        eyebrow="Nueva contraseña"
        title={
          <>
            Elige una clave{' '}
            <em className="mt-2 inline-block bg-aqua px-2 pb-1.5 pt-0.5 text-[0.82em] not-italic leading-[0.95] text-ink">
              segura
            </em>
          </>
        }
        description="Crea una contraseña nueva para tu cuenta. Al guardarla se cerrarán tus sesiones anteriores por seguridad."
      />

      <AuthCard>
        {!hasValidLinkShape ? (
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-aqua text-ink shadow-[4px_4px_0_0_#07131c]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Enlace incompleto
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
              Este enlace no es válido
            </h2>
            <div className="mt-5">
              <FormAlert tone="error">
                El enlace no contiene los datos necesarios para restablecer la contraseña. Solicita
                uno nuevo.
              </FormAlert>
            </div>
            <Link to="/recuperar-password" className="btn btn-primary btn-lg mt-6 w-full justify-center">
              Solicitar un enlace nuevo
              <ButtonIcon>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </ButtonIcon>
            </Link>
          </div>
        ) : completed ? (
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-aqua text-ink shadow-[4px_4px_0_0_#07131c]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Contraseña actualizada
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
              Ya puedes iniciar sesión
            </h2>
            <div className="mt-5">
              <FormAlert tone="success">
                Tu contraseña se actualizó correctamente. Cerramos tus sesiones anteriores por
                seguridad.
              </FormAlert>
            </div>
            <Link
              to="/login"
              state={{
                notice: 'Tu contraseña se actualizó. Inicia sesión con tu nueva contraseña.',
                email,
              }}
              className="btn btn-primary btn-lg mt-7 w-full justify-center"
            >
              Iniciar sesión
              <ButtonIcon>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </ButtonIcon>
            </Link>
          </div>
        ) : (
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-[2px] bg-ink text-aqua shadow-[4px_4px_0_0_#5eead4]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
              Restablecer contraseña
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-[-0.03em] text-ink [font-stretch:90%] sm:text-3xl">
              Crea tu nueva contraseña
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              La cuenta asociada es <strong className="font-bold text-ink">{email}</strong>.
            </p>

            {formError && (
              <div className="mt-6 space-y-3">
                <FormAlert tone="error">{formError}</FormAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
                hint={PASSWORD_HINT}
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

              <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
                {submitting ? 'Guardando…' : 'Guardar contraseña'}
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-ink/65">
              ¿El enlace ya no sirve?{' '}
              <Link to="/recuperar-password" className="font-bold text-ink underline decoration-aqua decoration-2 underline-offset-4 transition hover:text-ink/70">
                Solicita uno nuevo
              </Link>
            </p>
          </div>
        )}
      </AuthCard>
    </>
  )
}
