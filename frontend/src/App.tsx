import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/admin/AdminLayout'
import { RequireAuth } from './components/auth/RequireAuth'
import { Layout } from './components/layout/Layout'
import { ScrollToTop } from './components/layout/ScrollToTop'
import { AuthProvider } from './context/AuthProvider'
import { CartProvider } from './context/CartProvider'
import { AboutPage } from './pages/AboutPage'
import { AdminClientsPage } from './pages/AdminClientsPage'
import { AdminHomePage } from './pages/AdminHomePage'
import { AdminReportsPage } from './pages/AdminReportsPage'
import { AdminReservationsPage } from './pages/AdminReservationsPage'
import { AdminServicesPage } from './pages/AdminServicesPage'
import { AdminSettingsPage } from './pages/AdminSettingsPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MyAppointmentsPage } from './pages/MyAppointmentsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { ServicesPage } from './pages/ServicesPage'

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
              <Route path="carrito" element={<CartPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="registro" element={<RegisterPage />} />
              <Route path="recuperar-password" element={<ForgotPasswordPage />} />
              <Route path="restablecer-password" element={<ResetPasswordPage />} />
              <Route element={<RequireAuth />}>
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="mis-reservas" element={<MyAppointmentsPage />} />
                <Route path="mi-cuenta" element={<ProfilePage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route element={<RequireAuth role="Admin" />}>
              <Route element={<AdminLayout />}>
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
