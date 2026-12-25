import { ArrowRight, Check, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthCard } from '../components/auth/AuthCard'
import { AuthHero } from '../components/auth/AuthHero'
import { FormAlert } from '../components/auth/FormAlert'
import { TextField } from '../components/auth/TextField'
import { ButtonIcon } from '../components/ui/Button'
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

export function ProfilePage() {
  const { user, withAuth, updateUser, clearSession } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [profileErrors, setProfileErrors] = useState<Partial<Record<ProfileField, string>>>({})
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<Partial<Record<PasswordField, string>>>({})
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)

  if (!user) {
    return null
  }

  const firstName = user.fullName.split(' ')[0] || user.fullName
  const accountEmail = user.email

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = fullName.trim()
    const errors: Partial<Record<ProfileField, string>> = {}

    if (!cleanName) {
      errors.fullName = 'Ingresa tu nombre completo.'
    }

    const phoneError = validatePhone(phone)
    if (phoneError) {
      errors.phone = phoneError
    }

    setProfileErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSavingProfile(true)
    setProfileError(null)
    setProfileSuccess(null)

    try {
      const updated = await withAuth((token) =>
        updateProfile(token, {
          fullName: cleanName,
          phone: phone.trim() || null,
        }),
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

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Partial<Record<PasswordField, string>> = {}

    if (!currentPassword) {
      errors.currentPassword = 'Ingresa tu contraseña actual.'
    }

    const policyError = validatePassword(newPassword)
    if (policyError) {
      errors.newPassword = policyError
    }

    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.'
    }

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
    <>
      <AuthHero
        eyebrow="Mi cuenta"
        title={
          <>
            Hola,{' '}
            <em className="block font-display text-[1.1em] font-normal italic leading-[0.95] tracking-[-0.01em] text-aqua">
              {firstName}
            </em>
          </>
        }
        description="Actualiza tus datos personales, revisa tu sesión y cambia tu contraseña cuando lo necesites."
      />

      <AuthCard wide>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <section className="lg:col-span-7" aria-labelledby="profile-data-title">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-white">
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="profile-data-title"
                    className="text-xl font-extrabold tracking-[-0.025em] text-ink"
                  >
                    Datos personales
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/60">
                    Nombre y teléfono de contacto de tu cuenta.
                  </p>
                </div>
              </div>
              <span className="hidden shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary sm:inline-flex">
                {roleLabel(user.role)}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {profileSuccess && <FormAlert tone="success">{profileSuccess}</FormAlert>}
              {profileError && <FormAlert tone="error">{profileError}</FormAlert>}
            </div>

            <form onSubmit={handleProfileSubmit} noValidate className="mt-5 space-y-5">
              <TextField
                id="profile-full-name"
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
                id="profile-email"
                label="Correo electrónico"
                type="email"
                name="email"
                value={user.email}
                readOnly
                hint="El correo electrónico no se puede cambiar desde aquí."
              />

              <TextField
                id="profile-phone"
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

              <button type="submit" disabled={savingProfile} className="btn btn-primary w-full sm:w-auto">
                {savingProfile ? 'Guardando…' : 'Guardar cambios'}
                <ButtonIcon>
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </button>
            </form>
          </section>

          <div className="lg:col-span-5">
            <section
              aria-labelledby="profile-password-title"
              className="rounded-2xl border border-ink/[0.08] bg-mist/60 p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-aqua">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="profile-password-title"
                    className="text-xl font-extrabold tracking-[-0.025em] text-ink"
                  >
                    Cambiar contraseña
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/60">
                    Se cerrarán todas tus sesiones, incluida esta.
                  </p>
                </div>
              </div>

              {passwordError && (
                <div className="mt-5">
                  <FormAlert tone="error">{passwordError}</FormAlert>
                </div>
              )}

              <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
                <input
                  type="email"
                  name="username"
                  autoComplete="username"
                  value={accountEmail}
                  readOnly
                  hidden
                />
                <TextField
                  id="profile-current-password"
                  label="Contraseña actual"
                  type="password"
                  name="currentPassword"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value)
                    setPasswordErrors((previous) => ({ ...previous, currentPassword: undefined }))
                  }}
                  error={passwordErrors.currentPassword}
                  required
                />

                <TextField
                  id="profile-new-password"
                  label="Contraseña nueva"
                  type="password"
                  name="newPassword"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    setPasswordErrors((previous) => ({ ...previous, newPassword: undefined }))
                  }}
                  error={passwordErrors.newPassword}
                  hint={PASSWORD_HINT}
                  required
                />

                <TextField
                  id="profile-confirm-password"
                  label="Confirmar contraseña nueva"
                  type="password"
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

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="btn btn-outline w-full justify-center"
                >
                  {changingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
                  <ButtonIcon>
                    <ShieldCheck className="h-4 w-4" strokeWidth={2.5} />
                  </ButtonIcon>
                </button>
              </form>
            </section>

            <div className="mt-4 rounded-2xl bg-night p-5 text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-aqua">
                {user.role === 'Admin' ? 'Administración' : 'Próximamente'}
              </p>
              <h2 className="mt-2 text-lg font-extrabold tracking-[-0.02em]">
                {user.role === 'Admin' ? 'Tu panel de administración' : 'Mis reservas'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                {user.role === 'Admin'
                  ? 'El panel con servicios, citas e indicadores se habilitará en la siguiente porción.'
                  : 'Muy pronto podrás reservar, cancelar y reprogramar tus citas desde tu cuenta.'}
              </p>
              <Link
                to={user.role === 'Admin' ? '/admin' : '/servicios'}
                className="btn btn-primary btn-sm mt-4 w-full justify-center"
              >
                {user.role === 'Admin' ? 'Ir al panel' : 'Ver servicios'}
                <ButtonIcon>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </ButtonIcon>
              </Link>
            </div>
          </div>
        </div>
      </AuthCard>
    </>
  )
}
