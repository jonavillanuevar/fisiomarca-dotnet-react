import { expect, type Page } from '@playwright/test'

export const DEMO_ADMIN = { email: 'admin@demo.com', password: 'Admin1234' } as const
export const DEMO_CLIENT = { email: 'cliente@demo.com', password: 'Cliente1234' } as const

/** Sufijo único para nombres y correos creados por los E2E (la base no se reinicia entre tests). */
export function uniqueSuffix(): string {
  return `${Date.now()}${Math.floor(Math.random() * 1000)}`
}

/** Inicia sesión desde /login y deja que el test espere la redirección por rol. */
export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}

/** Comprueba que la página no genera scroll horizontal (móvil/escritorio). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow, 'La página no debe tener scroll horizontal').toBeLessThanOrEqual(1)
}

/**
 * Amplía el rango de fechas de Reservas para incluir las citas de ejemplo de varios meses.
 * El rango por defecto es el mes calendario en curso; a inicio de mes podría tener menos
 * de 10 citas y no ejercitaría la paginación real.
 */
export async function widenReservationRange(page: Page): Promise<void> {
  const now = new Date()
  const format = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate(),
    ).padStart(2, '0')}`
  const from = format(new Date(now.getFullYear(), now.getMonth() - 3, 1))
  const to = format(new Date(now.getFullYear(), now.getMonth() + 2, 15))

  const response = page.waitForResponse(
    (candidate) =>
      candidate.url().includes('/api/admin/appointments') &&
      candidate.url().includes(`from=${from}`) &&
      candidate.url().includes(`to=${to}`) &&
      candidate.ok(),
  )
  await page.locator('#reservations-from').fill(from)
  await page.locator('#reservations-to').fill(to)
  await response
}

/** Navega dentro del panel usando el sidebar/drawer visible. */
export async function goToAdminSection(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Navegación del panel' })
    .getByRole('link', { name, exact: true })
    .click()
}
