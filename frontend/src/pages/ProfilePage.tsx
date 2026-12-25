import { ArrowRight } from 'lucide-react'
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
    <div className="client-panel">
      {/* Cabecera al estilo del Panel original */}
      <div className="panel-card mb-4">
        <div className="flex flex-col justify-between gap-3 p-4 md:flex-row md:items-center md:p-5">
          <h1 className="panel-welcome-title">Hola, {firstName}!</h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className="btn btn-primary panel-tab">Mi Perfil</span>
            <Link to="/servicios" className="btn btn-outline-primary panel-tab">
              Reservar sesión
            </Link>
            {user.role === 'Admin' && (
              <Link to="/admin" className="btn btn-outline-primary panel-tab">
                Ir al panel
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Datos personales */}
        <section className="panel-card p-5 md:p-6 lg:col-span-7" aria-labelledby="profile-data-title">
          <div className="mb-5 flex items-center gap-3">
            <div className="profile-avatar" aria-hidden="true">
              {(user.fullName.charAt(0) || 'U').toUpperCase()}
            </div>
            <div>
              <h2 id="profile-data-title" className="panel-section-title">
                Datos personales
              </h2>
              <p className="panel-subtitle">
                Gestiona tu información personal · {roleLabel(user.role)}
              </p>
            </div>
          </div>

          <div className="mb-4 space-y-3">
            {profileSuccess && <FormAlert tone="success">{profileSuccess}</FormAlert>}
            {profileError && <FormAlert tone="error">{profileError}</FormAlert>}
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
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

            <div className="flex flex-wrap gap-2 pt-1">
              <button type="submit" disabled={savingProfile} className="btn btn-fm-primary">
                {savingProfile ? 'Guardando…' : 'Guardar cambios'}
              </button>
              <Link to="/servicios" className="btn btn-fm-outline">
                Ir a servicios
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </form>
        </section>

        {/* Cambiar contraseña */}
        <section
          className="panel-card h-fit p-5 md:p-6 lg:col-span-5"
          aria-labelledby="profile-password-title"
        >
          <div className="mb-5">
            <h2 id="profile-password-title" className="panel-section-title">
              Cambiar contraseña
            </h2>
            <p className="panel-subtitle">
              Se cerrarán todas tus sesiones, incluida esta, al guardar.
            </p>
          </div>

          {passwordError && (
            <div className="mb-4">
              <FormAlert tone="error">{passwordError}</FormAlert>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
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

            <p className="fm-field-hint">{PASSWORD_HINT}</p>

            <button
              type="submit"
              disabled={changingPassword}
              className="btn btn-fm-primary w-full"
            >
              {changingPassword ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
