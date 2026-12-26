import { ArrowUpRight, KeyRound, Save, ShieldCheck, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
  const [showPasswordForm, setShowPasswordForm] = useState(false)

  if (!user) {
    return null
  }

  function closePasswordForm() {
    setShowPasswordForm(false)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordErrors({})
    setPasswordError(null)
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
    <div className="bg-mist">
      <section className="relative overflow-hidden bg-navy pb-16 pt-36 text-white lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-electric/30 blur-3xl"
        />
        <div className="v2-container relative">
          <span className="v2-chip border border-white/20 bg-white/10 text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-electric-soft" aria-hidden="true" />
            Mi cuenta
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Hola, {firstName}.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">
            Actualiza tus datos personales, revisa tu sesión y cambia tu contraseña cuando lo
            necesites.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <span className="v2-btn v2-btn-white v2-btn-sm">Mi Perfil</span>
            <Link to="/mis-reservas" className="v2-btn v2-btn-outline-light v2-btn-sm">
              Mis reservas
            </Link>
            <Link to="/servicios" className="v2-btn v2-btn-outline-light v2-btn-sm">
              Reservar sesión
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {user.role === 'Admin' && (
              <Link to="/admin" className="v2-btn v2-btn-outline-light v2-btn-sm">
                Ir al panel
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="relative z-10 pb-20 pt-10">
        <div className="v2-container">
          <div className="grid gap-6 lg:grid-cols-12">
            <section
              className="rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-35px_rgba(3,15,43,0.4)] sm:p-8 lg:col-span-7"
              aria-labelledby="profile-data-title"
            >
              <div className="flex items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-electric text-xl font-extrabold text-white">
                  {(user.fullName.charAt(0) || 'U').toUpperCase()}
                </div>
                <div>
                  <h2 id="profile-data-title" className="text-2xl font-extrabold tracking-[-0.03em] text-ink">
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

                <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                  <button type="submit" disabled={savingProfile} className="v2-btn v2-btn-blue">
                    {savingProfile ? 'Guardando…' : 'Guardar cambios'}
                    <Save className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link to="/servicios" className="v2-btn v2-btn-outline-dark">
                    Ir a servicios
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </form>
            </section>

            {showPasswordForm ? (
              <section
                id="profile-password-panel"
                className="h-fit rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-35px_rgba(3,15,43,0.4)] sm:p-8 lg:col-span-5"
                aria-labelledby="profile-password-title"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h2
                        id="profile-password-title"
                        className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                      >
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
                    autoFocus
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

                  <p className="v2-field-hint">{PASSWORD_HINT}</p>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="v2-btn v2-btn-blue w-full"
                  >
                    {changingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
                  </button>
                </form>
              </section>
            ) : (
              <section
                className="h-fit rounded-[2rem] border border-line bg-white p-6 shadow-[0_28px_60px_-35px_rgba(3,15,43,0.4)] sm:p-8 lg:col-span-5"
                aria-labelledby="profile-password-cta-title"
              >
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-electric/10 text-electric">
                    <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h2
                      id="profile-password-cta-title"
                      className="text-2xl font-extrabold tracking-[-0.03em] text-ink"
                    >
                      Contraseña
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Actualízala solo cuando lo necesites.
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-muted">
                  Si olvidaste tu contraseña, pulsa el botón para cambiarla. Por seguridad, te
                  pediremos la contraseña actual y se cerrarán todas tus sesiones, incluida esta.
                </p>

                <button
                  type="button"
                  onClick={() => setShowPasswordForm(true)}
                  className="v2-btn v2-btn-blue mt-6 w-full"
                >
                  ¿Olvidaste tu contraseña?
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </button>
              </section>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
