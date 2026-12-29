import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './components/auth/RequireAuth'
import { Layout } from './components/layout/Layout'
import { ScrollToTop } from './components/layout/ScrollToTop'
import { PageLoading } from './components/ui/PageLoading'
import { AuthProvider } from './context/AuthProvider'
import { CartProvider } from './context/CartProvider'
import { HomePage } from './pages/HomePage'

// La portada y el layout público se cargan en el bundle inicial; el resto de rutas
// (incluido todo el panel con Chart.js y FullCalendar) se descargan bajo demanda.
const ServicesPage = lazy(() => import('./pages/ServicesPage').then((module) => ({ default: module.ServicesPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })))
const ContactPage = lazy(() => import('./pages/ContactPage').then((module) => ({ default: module.ContactPage })))
const CartPage = lazy(() => import('./pages/CartPage').then((module) => ({ default: module.CartPage })))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })),
)
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const MyAppointmentsPage = lazy(() =>
  import('./pages/MyAppointmentsPage').then((module) => ({ default: module.MyAppointmentsPage })),
)
const PaymentResultPage = lazy(() =>
  import('./pages/PaymentResultPage').then((module) => ({ default: module.PaymentResultPage })),
)
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((module) => ({ default: module.AdminLayout })),
)
const AdminHomePage = lazy(() =>
  import('./pages/AdminHomePage').then((module) => ({ default: module.AdminHomePage })),
)
const AdminReservationsPage = lazy(() =>
  import('./pages/AdminReservationsPage').then((module) => ({ default: module.AdminReservationsPage })),
)
const AdminServicesPage = lazy(() =>
  import('./pages/AdminServicesPage').then((module) => ({ default: module.AdminServicesPage })),
)
const AdminClientsPage = lazy(() =>
  import('./pages/AdminClientsPage').then((module) => ({ default: module.AdminClientsPage })),
)
const AdminReportsPage = lazy(() =>
  import('./pages/AdminReportsPage').then((module) => ({ default: module.AdminReportsPage })),
)
const AdminSettingsPage = lazy(() =>
  import('./pages/AdminSettingsPage').then((module) => ({ default: module.AdminSettingsPage })),
)

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="servicios" element={<ServicesPage />} />
              <Route path="nosotros" element={<AboutPage />} />
              <Route path="contacto" element={<ContactPage />} />
              <Route path="carrito" element={<CartPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="registro" element={<RegisterPage />} />
              <Route path="recuperar-password" element={<ForgotPasswordPage />} />
              <Route path="restablecer-password" element={<ResetPasswordPage />} />
              <Route element={<RequireAuth />}>
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="pago/:reference" element={<PaymentResultPage />} />
                <Route path="mis-reservas" element={<MyAppointmentsPage />} />
                <Route path="mi-cuenta" element={<ProfilePage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route element={<RequireAuth role="Admin" />}>
              <Route
                element={
                  <Suspense fallback={<PageLoading admin />}>
                    <AdminLayout />
                  </Suspense>
                }
              >
                <Route path="admin" element={<AdminHomePage />} />
                <Route path="admin/reservas" element={<AdminReservationsPage />} />
                <Route path="admin/servicios" element={<AdminServicesPage />} />
                <Route path="admin/clientes" element={<AdminClientsPage />} />
                <Route path="admin/reportes" element={<AdminReportsPage />} />
                <Route path="admin/configuracion" element={<AdminSettingsPage />} />
              </Route>
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
