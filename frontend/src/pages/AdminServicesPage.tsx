import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImageOff,
  LoaderCircle,
  Pencil,
  Plus,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pagination } from '../components/admin/Pagination'
import { FormAlert } from '../components/auth/FormAlert'
import { useAuth } from '../context/auth-context'
import { createAdminService, getAdminCategories, getAdminServices, updateAdminService } from '../lib/adminApi'
import { ApiError } from '../lib/authApi'
import { formatSoles } from '../lib/format'
import type { AdminCategoryItem, AdminServiceItem, SaveServicePayload } from '../types/admin'

const PAGE_SIZE = 9

export function AdminServicesPage() {
  const { withAuth } = useAuth()

  const [services, setServices] = useState<AdminServiceItem[]>([])
  const [categories, setCategories] = useState<AdminCategoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminServiceItem | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [page, setPage] = useState(1)

  const loadData = useCallback(async () => {
    try {
      const [serviceList, categoryList] = await withAuth((token) =>
        Promise.all([getAdminServices(token), getAdminCategories(token)]),
      )
      setServices(serviceList)
      setCategories(categoryList)
      setError(null)
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudieron cargar los servicios. Inténtalo de nuevo.',
      )
    } finally {
      setLoading(false)
    }
  }, [withAuth])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void loadData()
  }, [loadData])

  useEffect(() => {
    if (!formOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) setFormOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [formOpen, saving])

  const activeCount = services.filter((service) => service.isActive).length
  const totalPages = Math.max(1, Math.ceil(services.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedServices = services.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setName('')
    setDescription('')
    setPrice('')
    setCategoryId('')
    setImageUrl('')
    setIsActive(true)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(service: AdminServiceItem) {
    setEditing(service)
    setName(service.name)
    setDescription(service.description ?? '')
    setPrice(String(service.price))
    setCategoryId(service.categoryId ? String(service.categoryId) : '')
    setImageUrl(service.imageUrl ?? '')
    setIsActive(service.isActive)
    setFormError(null)
    setSuccess(null)
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanName = name.trim()
    const parsedPrice = Number(price)

    if (!cleanName) {
      setFormError('El nombre del servicio es obligatorio.')
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('El precio debe ser mayor a 0.')
      return
    }

    const payload: SaveServicePayload = {
      name: cleanName,
      description: description.trim() || null,
      price: parsedPrice,
      categoryId: categoryId ? Number(categoryId) : null,
      imageUrl: imageUrl.trim() || null,
      isActive,
    }

    setSaving(true)
    setFormError(null)
    try {
      const saved = editing
        ? await withAuth((token) => updateAdminService(token, editing.id, payload))
        : await withAuth((token) => createAdminService(token, payload))

      setServices((previous) => {
        const exists = previous.some((item) => item.id === saved.id)
        const next = exists
          ? previous.map((item) => (item.id === saved.id ? saved : item))
          : [...previous, saved]
        return next.sort((a, b) => a.name.localeCompare(b.name, 'es'))
      })
      setSuccess(
        editing
          ? `“${saved.name}” se actualizó correctamente.`
          : `“${saved.name}” se creó correctamente.`,
      )
      if (!editing) setPage(1)
      setFormOpen(false)
    } catch (requestError) {
      setFormError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo guardar el servicio. Inténtalo de nuevo.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(service: AdminServiceItem) {
    setTogglingId(service.id)
    setError(null)
    setSuccess(null)

    try {
      const updated = await withAuth((token) =>
        updateAdminService(token, service.id, {
          name: service.name,
          description: service.description,
          price: service.price,
          categoryId: service.categoryId,
          imageUrl: service.imageUrl,
          isActive: !service.isActive,
        }),
      )
      setServices((previous) => previous.map((item) => (item.id === updated.id ? updated : item)))
      setSuccess(
        updated.isActive
          ? `“${updated.name}” se activó y ya aparece en el catálogo público.`
          : `“${updated.name}” se desactivó; se oculta del catálogo público y conserva su historial.`,
      )
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo cambiar el estado del servicio. Inténtalo de nuevo.',
      )
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div>
      <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="v2-eyebrow text-electric">Catálogo</span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
            Servicios
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Crea, edita y activa los tratamientos del catálogo. Los servicios inactivos se ocultan
            de la web pública pero se conservan en el panel y en las citas históricas. Hay{' '}
            {services.length} {services.length === 1 ? 'servicio' : 'servicios'} ({activeCount}{' '}
            {activeCount === 1 ? 'activo' : 'activos'}).
          </p>
        </div>
        <button type="button" onClick={openCreate} className="v2-btn v2-btn-blue v2-btn-sm shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo servicio
        </button>
      </header>

          {success && <FormAlert tone="success">{success}</FormAlert>}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1">
                <FormAlert tone="error">{error}</FormAlert>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setLoading(true)
                  void loadData()
                }}
                className="v2-btn v2-btn-outline-dark v2-btn-sm"
              >
                Reintentar
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2.5 rounded-[2rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
              <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
              Cargando servicios…
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-[2rem] border border-line bg-white px-6 py-14 text-center">
              <p className="text-xl font-extrabold text-ink">Aún no hay servicios</p>
              <p className="mt-2 text-sm text-muted">Crea el primer servicio del catálogo.</p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-[1.8rem] border border-line bg-white shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-mist/70 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                        <th className="px-5 py-4">Imagen</th>
                        <th className="px-5 py-4">Servicio</th>
                        <th className="px-5 py-4">Categoría</th>
                        <th className="px-5 py-4">Precio</th>
                        <th className="px-5 py-4">Estado</th>
                        <th className="px-5 py-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {pagedServices.map((service) => (
                        <tr key={service.id} className={service.isActive ? '' : 'bg-mist/40'}>
                          <td className="px-5 py-4">
                            <div className="h-14 w-20 overflow-hidden rounded-[0.9rem] bg-mist">
                              {service.imageUrl ? (
                                <img
                                  src={service.imageUrl}
                                  alt={service.name}
                                  loading="lazy"
                                  decoding="async"
                                  className={`h-full w-full object-cover ${service.isActive ? '' : 'grayscale'}`}
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-muted">
                                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-extrabold text-ink">{service.name}</p>
                            <p className="mt-1 line-clamp-2 max-w-sm text-xs leading-relaxed text-muted">
                              {service.description ?? 'Sin descripción.'}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <span className="block max-w-[13rem] text-xs font-semibold leading-snug text-muted">
                              {service.categoryName ?? 'Sin categoría'}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-extrabold text-ink">
                            {formatSoles(service.price)}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] ${
                                service.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-mist text-muted'
                              }`}
                            >
                              {service.isActive ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEdit(service)}
                                className="v2-btn v2-btn-outline-dark v2-btn-sm"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Editar
                              </button>
                              <button
                                type="button"
                                disabled={togglingId === service.id}
                                onClick={() => void handleToggle(service)}
                                className={`v2-btn v2-btn-sm ${
                                  service.isActive
                                    ? 'border border-line bg-white text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                                    : 'v2-btn-blue'
                                }`}
                              >
                                {togglingId === service.id ? (
                                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : service.isActive ? (
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {service.isActive ? 'Desactivar' : 'Activar'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
              {pagedServices.map((service) => (
                <article
                  key={service.id}
                  className={`flex flex-col overflow-hidden rounded-[1.9rem] border border-line bg-white shadow-[0_24px_55px_-40px_rgba(3,15,43,0.45)] transition ${
                    service.isActive ? '' : 'bg-mist/40'
                  }`}
                >
                  <div className="relative m-3 mb-0 aspect-[16/9] overflow-hidden rounded-[1.4rem] bg-mist">
                    {service.imageUrl ? (
                      <img
                        src={service.imageUrl}
                        alt={service.name}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover ${service.isActive ? '' : 'grayscale'}`}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted">
                        <ImageOff className="h-7 w-7" aria-hidden="true" />
                      </div>
                    )}
                    <span
                      className={`v2-chip absolute left-3 top-3 ${
                        service.isActive ? 'bg-emerald-500 text-white' : 'bg-navy/85 text-white'
                      }`}
                    >
                      {service.isActive ? 'Activo' : 'Inactivo'}
                    </span>
                    <span className="v2-chip absolute bottom-3 right-3 bg-white/95 text-navy">
                      {formatSoles(service.price)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <span className="v2-chip w-fit max-w-full truncate bg-mist text-muted">
                      {service.categoryName ?? 'Sin categoría'}
                    </span>
                    <h2 className="mt-2.5 text-xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
                      {service.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                      {service.description ?? 'Sin descripción.'}
                    </p>

                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                      <button
                        type="button"
                        onClick={() => openEdit(service)}
                        className="v2-btn v2-btn-outline-dark v2-btn-sm flex-1"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === service.id}
                        onClick={() => void handleToggle(service)}
                        className={`v2-btn v2-btn-sm flex-1 ${
                          service.isActive
                            ? 'border border-line bg-white text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                            : 'v2-btn-blue'
                        }`}
                      >
                        {togglingId === service.id ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : service.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {service.isActive ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              </div>
            </>
          )}
      </div>

      {services.length > 0 && (
        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          totalItems={services.length}
          onPageChange={setPage}
          itemLabel={['servicio', 'servicios']}
        />
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-navy-deep/70 p-4 backdrop-blur-sm sm:items-center"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeForm()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-form-title"
            className="my-6 w-full max-w-2xl rounded-[2rem] border border-line bg-white p-6 shadow-[0_40px_90px_-30px_rgba(3,15,43,0.8)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="v2-eyebrow text-electric">
                  {editing ? 'Editar servicio' : 'Nuevo servicio'}
                </span>
                <h2
                  id="service-form-title"
                  className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl"
                >
                  {editing ? editing.name : 'Agregar al catálogo'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Cerrar formulario"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-ink/20 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="mt-5">
                <FormAlert tone="error">{formError}</FormAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="service-name" className="v2-label">
                  Nombre
                </label>
                <input
                  id="service-name"
                  type="text"
                  maxLength={150}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ej.: Masaje terapéutico"
                  className="v2-input"
                  autoFocus
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="service-price" className="v2-label">
                    Precio (S/)
                  </label>
                  <input
                    id="service-price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="70"
                    className="v2-input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="service-category" className="v2-label">
                    Categoría
                  </label>
                  <select
                    id="service-category"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    className="v2-input"
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="service-description" className="v2-label">
                  Descripción (opcional)
                </label>
                <textarea
                  id="service-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe brevemente el tratamiento…"
                  className="v2-input resize-none"
                />
              </div>

              <div>
                <label htmlFor="service-image" className="v2-label">
                  Imagen (opcional)
                </label>
                <input
                  id="service-image"
                  type="text"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="/images/services/relajante.webp"
                  className="v2-input"
                />
                <p className="v2-field-hint">
                  Ruta relativa del catálogo (por ejemplo <code>/images/services/relajante.webp</code>) o URL https.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-[1.3rem] border border-line bg-mist/60 px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1f5bff]"
                />
                <span>
                  <span className="block text-sm font-bold text-ink">Servicio activo</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    Si lo desactivas, se oculta del catálogo público y no se puede reservar, pero se
                    conserva en el panel y en las citas históricas.
                  </span>
                </span>
              </label>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="v2-btn v2-btn-outline-dark"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="v2-btn v2-btn-blue">
                  {saving ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Guardando…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {editing ? 'Guardar cambios' : 'Crear servicio'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
