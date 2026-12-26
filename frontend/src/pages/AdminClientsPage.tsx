import { AlertCircle, CalendarDays, LoaderCircle, MessageCircle, Search, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pagination } from '../components/admin/Pagination'
import { FormAlert } from '../components/auth/FormAlert'
import { useAuth } from '../context/auth-context'
import { getAdminClients } from '../lib/adminApi'
import {
  formatDateInputLong,
  limaDateInputFromUtc,
  limaTime,
} from '../lib/appointments'
import { ApiError } from '../lib/authApi'
import { whatsAppUrlForPhone } from '../lib/constants'
import { formatSoles } from '../lib/format'
import type { AdminClient } from '../types/admin'

function displayDate(utc: string): string {
  const [year, month, day] = limaDateInputFromUtc(utc).split('-')
  return `${day}/${month}/${year}`
}

const PAGE_SIZE = 10

export function AdminClientsPage() {
  const { withAuth } = useAuth()
  const [searchText, setSearchText] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [clients, setClients] = useState<AdminClient[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setAppliedSearch(searchText.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timeout)
  }, [searchText])

  useEffect(() => {
    let active = true
    withAuth((token) => getAdminClients(token, appliedSearch || undefined, page, PAGE_SIZE))
      .then((result) => {
        if (!active) return
        setClients(result.clients)
        setTotalItems(result.totalItems)
        if (result.page !== page) setPage(result.page)
        setError(null)
        setLoading(false)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'No se pudieron cargar los clientes. Inténtalo de nuevo.',
        )
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [appliedSearch, page, reloadKey, withAuth])

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="v2-eyebrow text-electric">Gestión</span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
            Clientes
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Revisa los clientes registrados, sus citas, ingresos generados y accede rápidamente a
            sus reservas o a WhatsApp.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="v2-chip bg-white text-muted shadow-[0_10px_24px_-20px_rgba(3,15,43,0.4)]">
            <Users className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
            {totalItems} {totalItems === 1 ? 'cliente' : 'clientes'}
          </span>
        </div>
      </header>

      <div className="rounded-[1.8rem] border border-line bg-white p-5 shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md">
            <label htmlFor="clients-search" className="v2-label">
              Buscar cliente
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="clients-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Nombre, correo o teléfono…"
                className="v2-input pl-11"
              />
            </div>
          </div>
          <span className="text-xs font-semibold text-muted">
            {loading ? 'Buscando…' : 'Los clientes se ordenan por nombre'}
          </span>
        </div>
      </div>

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
              setReloadKey((value) => value + 1)
            }}
            className="v2-btn v2-btn-outline-dark v2-btn-sm"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && clients.length === 0 ? (
        <div className="flex items-center justify-center gap-2.5 rounded-[1.8rem] border border-line bg-white px-6 py-16 text-sm font-semibold text-muted">
          <LoaderCircle className="h-5 w-5 animate-spin text-electric" aria-hidden="true" />
          Cargando clientes…
        </div>
      ) : clients.length === 0 ? (
        <div className="flex flex-col items-center rounded-[1.8rem] border border-line bg-white px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-electric/10 text-electric">
            <Users className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-xl font-extrabold text-ink">No hay clientes con esa búsqueda</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Prueba con otro nombre, correo o teléfono.
          </p>
        </div>
      ) : (
        <div className={`transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`} aria-busy={loading}>
          <div className="hidden overflow-hidden rounded-[1.8rem] border border-line bg-white shadow-[0_20px_45px_-35px_rgba(3,15,43,0.35)] lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-mist/70 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                    <th className="px-5 py-4">Cliente</th>
                    <th className="px-5 py-4">Contacto</th>
                    <th className="px-5 py-4">Citas</th>
                    <th className="px-5 py-4 text-right">Ingresos</th>
                    <th className="px-5 py-4">Próxima cita</th>
                    <th className="px-5 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {clients.map((client, index) => (
                    <motion.tr
                      key={client.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.25) }}
                      className="align-top transition hover:bg-mist/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-electric/10 text-sm font-extrabold text-electric">
                            {(client.fullName.charAt(0) || 'C').toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-extrabold text-ink">{client.fullName}</p>
                            <p className="mt-0.5 text-xs text-muted">{client.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-ink">{client.phone ?? 'Sin teléfono'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-extrabold text-ink">{client.totalAppointments} en total</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {client.scheduled} prog. · {client.attended} atend. · {client.cancelled} canc.
                        </p>
                      </td>
                      <td className="px-5 py-4 text-right font-extrabold text-ink">
                        {formatSoles(client.revenue)}
                      </td>
                      <td className="px-5 py-4">
                        {client.nextAppointmentUtc ? (
                          <>
                            <p className="whitespace-nowrap font-bold text-ink">
                              {displayDate(client.nextAppointmentUtc)}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                              <CalendarDays className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                              {limaTime(client.nextAppointmentUtc)}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-muted">
                            {client.lastAppointmentUtc
                              ? `Última: ${displayDate(client.lastAppointmentUtc)}`
                              : 'Sin citas'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Link
                            to={`/admin/reservas?search=${encodeURIComponent(client.email)}`}
                            className="v2-btn v2-btn-outline-dark v2-btn-sm"
                          >
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                            Ver reservas
                          </Link>
                          {client.phone && (
                            <a
                              href={whatsAppUrlForPhone(
                                client.phone,
                                `Hola ${client.fullName}, te escribimos de FisioMarca para coordinar tu próxima cita.`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="v2-btn v2-btn-sm border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 lg:hidden">
            {clients.map((client) => (
              <article
                key={client.id}
                className="rounded-[1.6rem] border border-line bg-white p-5 shadow-[0_24px_55px_-42px_rgba(3,15,43,0.45)]"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-electric/10 text-sm font-extrabold text-electric">
                    {(client.fullName.charAt(0) || 'C').toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold leading-tight text-ink">{client.fullName}</h2>
                    <p className="mt-0.5 truncate text-xs text-muted">{client.email}</p>
                    <p className="mt-0.5 text-xs font-semibold text-muted">
                      {client.phone ?? 'Sin teléfono'}
                    </p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[1.2rem] bg-mist px-4 py-3 text-sm">
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Citas</dt>
                    <dd className="mt-0.5 font-extrabold text-ink">{client.totalAppointments}</dd>
                    <dd className="text-[11px] text-muted">
                      {client.scheduled} prog. · {client.attended} atend.
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Ingresos</dt>
                    <dd className="mt-0.5 font-extrabold text-ink">{formatSoles(client.revenue)}</dd>
                    <dd className="text-[11px] text-muted">
                      {client.nextAppointmentUtc
                        ? `Próx.: ${displayDate(client.nextAppointmentUtc)}`
                        : client.lastAppointmentUtc
                          ? `Última: ${displayDate(client.lastAppointmentUtc)}`
                          : 'Sin citas'}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    to={`/admin/reservas?search=${encodeURIComponent(client.email)}`}
                    className="v2-btn v2-btn-outline-dark v2-btn-sm flex-1"
                  >
                    Ver reservas
                  </Link>
                  {client.phone && (
                    <a
                      href={whatsAppUrlForPhone(
                        client.phone,
                        `Hola ${client.fullName}, te escribimos de FisioMarca para coordinar tu próxima cita.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="v2-btn v2-btn-sm flex-1 border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      WhatsApp
                    </a>
                  )}
                </div>
                {client.nextAppointmentUtc && (
                  <p className="mt-3 text-xs font-semibold text-muted">
                    Próxima cita: {formatDateInputLong(limaDateInputFromUtc(client.nextAppointmentUtc))} ·{' '}
                    {limaTime(client.nextAppointmentUtc)}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {totalItems > 0 && (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={totalItems}
          onPageChange={setPage}
          itemLabel={['cliente', 'clientes']}
          disabled={loading}
        />
      )}

      {error && clients.length > 0 && (
        <div className="flex items-center gap-2 text-xs font-semibold text-red-600">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {error}
        </div>
      )}
    </div>
  )
}
