import { Eye, EyeOff, KeyRound, Save, ShieldCheck, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { useAuth } from '../context/auth-context'
import {
  PASSWORD_HINT,
  roleLabel,
  storeAuthFlash,
  validatePassword,
  validatePhone,
} from '../lib/auth'
import { ApiError, changePassword, updateProfile } from '../lib/authApi'

type ProfileField = 'fullName' | 'phone'
type PasswordField = 'currentPassword' | 'newPassword' | 'confirmPassword'

export function AdminSettingsPage() {
  const { user, withAuth, updateUser, clearSession } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [profileErrors, setProfileErrors] = useState<Partial<Record<ProfileField, string>>>({})
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)

  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<Partial<Record<PasswordField, string>>>({})
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)

  if (!user) {
    return null
  }

  const accountEmail = user.email

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = fullName.trim()
    const errors: Partial<Record<ProfileField, string>> = {}
    if (!cleanName) errors.fullName = 'Ingresa tu nombre completo.'
    const phoneError = validatePhone(phone)
    if (phoneError) errors.phone = phoneError
    setProfileErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSavingProfile(true)
    setProfileError(null)
    setProfileSuccess(null)
    try {
      const updated = await withAuth((token) =>
        updateProfile(token, { fullName: cleanName, phone: phone.trim() || null }),
      )
      updateUser(updated)
      setFullName(updated.fullName)
      setPhone(updated.phone ?? '')
      setProfileSuccess('Tus datos se actualizaron correctamente.')
    } catch (error) {
      setProfileError(
        error instanceof ApiError ? error.message : 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
      )
    } finally {
      setSavingProfile(false)
    }
  }

  function closePasswordForm() {
    setShowPasswordForm(false)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordErrors({})
    setPasswordError(null)
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Partial<Record<PasswordField, string>> = {}
    if (!currentPassword) errors.currentPassword = 'Ingresa tu contraseña actual.'
    const policyError = validatePassword(newPassword)
    if (policyError) errors.newPassword = policyError
    if (confirmPassword !== newPassword) errors.confirmPassword = 'Las contraseñas no coinciden.'
    setPasswordErrors(errors)
    if (Object.keys(errors).length > 0) return

    setChangingPassword(true)
    setPasswordError(null)
    try {
      await withAuth((token) =>
        changePassword(token, { currentPassword, newPassword, confirmPassword }),
      )
      storeAuthFlash({
        notice: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.',
        email: accountEmail,
      })
      navigate('/login', { replace: true })
      clearSession()
    } catch (error) {
      setPasswordError(
        error instanceof ApiError ? error.message : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.',
      )
      setChangingPassword(false)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <span className="v2-eyebrow text-electric">Sistema</span>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          Configuración
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Administra tu perfil de administrador y la seguridad de tu cuenta.
        </p>
      </header>

      <div className="mx-auto max-w-3xl space-y-6">
        <section
          className="rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-8"
          aria-labelledby="admin-profile-title"
        >
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-electric text-xl font-extrabold text-white">
              {(user.fullName.charAt(0) || 'A').toUpperCase()}
            </div>
            <div>
              <h2 id="admin-profile-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                Datos personales
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Gestiona tu información personal · {roleLabel(user.role)}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {profileSuccess && <FormAlert tone="success">{profileSuccess}</FormAlert>}
            {profileError && <FormAlert tone="error">{profileError}</FormAlert>}
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="mt-5 space-y-4">
            <TextField
              id="admin-full-name"
              label="Nombre completo"
              name="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value)
                setProfileErrors((previous) => ({ ...previous, fullName: undefined }))
              }}
              error={profileErrors.fullName}
              required
            />
            <TextField
              id="admin-email"
              label="Correo electrónico"
              type="email"
              name="email"
              value={user.email}
              readOnly
              hint="El correo electrónico no se puede cambiar desde aquí."
            />
            <TextField
              id="admin-phone"
              label="Teléfono (opcional)"
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="Ej.: 999 888 777"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                setProfileErrors((previous) => ({ ...previous, phone: undefined }))
              }}
              error={profileErrors.phone}
              hint="Opcional. Se usará solo para armar enlaces de WhatsApp."
            />

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <button type="submit" disabled={savingProfile} className="v2-btn v2-btn-blue">
                {savingProfile ? 'Guardando…' : 'Guardar cambios'}
                <Save className="h-4 w-4" aria-hidden="true" />
              </button>
              {!showPasswordForm && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordForm(true)
                    setProfileSuccess(null)
                  }}
                  className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-electric underline decoration-electric/30 decoration-2 underline-offset-4 transition hover:text-electric/80 hover:decoration-electric sm:ml-auto sm:self-auto"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  ¿Quieres cambiar tu contraseña?
                </button>
              )}
            </div>
          </form>
        </section>

        {showPasswordForm && (
          <section
            className="rounded-[1.8rem] border border-line bg-white p-6 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-8"
            aria-labelledby="admin-password-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="admin-password-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    Cambiar contraseña
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Se cerrarán todas tus sesiones, incluida esta.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePasswordForm}
                aria-label="Cerrar cambio de contraseña"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-ink/20 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {passwordError && (
              <div className="mt-5">
                <FormAlert tone="error">{passwordError}</FormAlert>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
              <input type="email" name="username" autoComplete="username" value={accountEmail} readOnly hidden />
              <TextField
                id="admin-current-password"
                label="Contraseña actual"
                type={showPasswords ? 'text' : 'password'}
                name="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value)
                  setPasswordErrors((previous) => ({ ...previous, currentPassword: undefined }))
                }}
                error={passwordErrors.currentPassword}
                autoFocus
                required
              />
              <TextField
                id="admin-new-password"
                label="Contraseña nueva"
                type={showPasswords ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  setPasswordErrors((previous) => ({ ...previous, newPassword: undefined }))
                }}
                error={passwordErrors.newPassword}
                required
              />
              <TextField
                id="admin-confirm-password"
                label="Confirmar contraseña nueva"
                type={showPasswords ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setPasswordErrors((previous) => ({ ...previous, confirmPassword: undefined }))
                }}
                error={passwordErrors.confirmPassword}
                required
              />
              <p className="v2-field-hint">{PASSWORD_HINT}</p>

              <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setShowPasswords((value) => !value)}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-muted transition hover:text-ink"
                >
                  {showPasswords ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {showPasswords ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="v2-btn v2-btn-blue sm:min-w-[14rem]"
                >
                  {changingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}
