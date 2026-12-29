import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { whatsAppUrl } from '../../lib/constants'
import { PageLoading } from '../ui/PageLoading'
import { WhatsAppIcon } from '../ui/SocialIcons'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-electric focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
      >
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido" className="flex-1">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {/* Acceso flotante a WhatsApp en toda la web pública: queda fijo abajo a la derecha al hacer scroll. */}
      <a
        href={whatsAppUrl('Hola FisioMarca, quiero información sobre sus servicios.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escribir a FisioMarca por WhatsApp"
        title="Escríbenos por WhatsApp"
        className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_18px_40px_-12px_rgba(37,211,102,0.85)] transition hover:-translate-y-0.5 hover:bg-[#1EBE5A] sm:bottom-6 sm:right-6"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>
    </div>
  )
}
