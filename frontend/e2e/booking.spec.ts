import { expect, test } from '@playwright/test'
import { DEMO_CLIENT, uniqueSuffix } from './helpers'

test.describe('Reserva del cliente', () => {
  test('carrito (2 servicios) → registro → checkout → mis reservas (cancelar y reprogramar)', async ({
    page,
  }) => {
    const suffix = uniqueSuffix()
    const email = `e2e.cliente.${suffix}@demo.com`
    const password = 'Cliente1234'

    // 1) Catálogo: búsqueda "masaje" y dos servicios al carrito.
    await page.goto('/servicios?q=masaje')
    const cards = page.locator('main article')
    await expect(cards).toHaveCount(5)
    await page.getByRole('button', { name: 'Agregar Descarga muscular al carrito' }).click()
    await page.getByRole('button', { name: 'Agregar Masaje relajante al carrito' }).click()
    await expect(
      page.getByRole('button', { name: 'Descarga muscular ya está en el carrito' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Masaje relajante ya está en el carrito' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Carrito de servicios (2)' }).first()).toBeVisible()

    // 2) Carrito: 2 servicios, 90 min, total S/ 130.
    await page.goto('/carrito')
    await expect(page.getByRole('heading', { name: 'Tu carrito de servicios.' })).toBeVisible()
    await expect(page.getByText('2 de 3')).toBeVisible()
    await expect(page.getByText('90 min')).toBeVisible()
    await expect(page.getByText('S/ 130').first()).toBeVisible()

    // 3) Checkout sin sesión → login → registro → vuelve al checkout conservando el carrito.
    await page.getByRole('link', { name: 'Continuar al checkout' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.locator('main').getByRole('link', { name: 'Crear cuenta' }).click()
    await expect(page).toHaveURL(/\/registro$/)

    await page.getByLabel('Nombre completo').fill('Cliente E2E')
    await page.getByLabel('Correo electrónico').fill(email)
    await page.getByLabel('Teléfono (opcional)').fill('987654321')
    await page.getByLabel('Contraseña', { exact: true }).fill(password)
    await page.getByLabel('Confirmar contraseña').fill(password)
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click()

    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByRole('heading', { name: '2 servicios' })).toBeVisible()

    // 4) Elegir la primera franja disponible y confirmar la reserva múltiple.
    const slot = page.locator('main button[aria-pressed]:not([disabled])').first()
    await expect(slot).toBeVisible()
    await slot.click()
    await expect(page.locator('main button[aria-pressed="true"]')).toHaveCount(1)
    await page.locator('#checkout-notes').fill('Reserva creada por la prueba E2E')

    await page.getByRole('button', { name: 'Confirmar reserva' }).click()
    await expect(page.getByRole('heading', { name: '¡Reserva confirmada!' })).toBeVisible()
    const confirmed = page.locator('main li', { hasText: 'Cita #' })
    await expect(confirmed).toHaveCount(2)
    await expect(page.locator('main li', { hasText: 'Descarga muscular' })).toBeVisible()
    await expect(page.locator('main li', { hasText: 'Masaje relajante' })).toBeVisible()
    await expect(page.locator('main li', { hasText: 'Programada' })).toHaveCount(2)
    await expect(page.getByText('S/ 130').first()).toBeVisible()

    // 5) Mis reservas: aparecen las dos citas.
    await page.getByRole('link', { name: 'Ver mis reservas' }).click()
    await expect(page).toHaveURL(/\/mis-reservas$/)

    const canceledArticle = page.locator('article', { hasText: 'Descarga muscular' })
    const rescheduledArticle = page.locator('article', { hasText: 'Masaje relajante' })
    await expect(canceledArticle).toBeVisible()
    await expect(rescheduledArticle).toBeVisible()

    // 6) Cancelar la primera cita (con confirmación).
    await canceledArticle.getByRole('button', { name: 'Cancelar cita' }).click()
    await canceledArticle.getByRole('button', { name: 'Sí, cancelar' }).click()
    await expect(
      page.getByText('Cita cancelada. La franja quedó libre nuevamente.'),
    ).toBeVisible()
    await expect(canceledArticle.getByText('Cancelada', { exact: true })).toBeVisible()

    // 7) Reprogramar la segunda cita (la propia franja queda disponible al excluirse).
    await rescheduledArticle.getByRole('button', { name: 'Reprogramar' }).click()
    const rescheduleSlot = rescheduledArticle
      .locator('button[aria-pressed]:not([disabled])')
      .first()
    await expect(rescheduleSlot).toBeVisible()
    await rescheduleSlot.click()
    await rescheduledArticle.getByRole('button', { name: 'Guardar nueva fecha' }).click()
    await expect(
      page.getByText('Cita reprogramada correctamente. Se aplicó el precio vigente del servicio.'),
    ).toBeVisible()
    await expect(rescheduledArticle.getByText('Programada', { exact: true })).toBeVisible()

    // 8) La sesión y las citas persisten tras recargar (refresh token en cookie HttpOnly).
    await page.reload()
    await expect(rescheduledArticle).toBeVisible()
    await expect(rescheduledArticle.getByText('Programada', { exact: true })).toBeVisible()
    await expect(canceledArticle.getByText('Cancelada', { exact: true })).toBeVisible()

    // 9) Un cliente no puede entrar al panel.
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible()
    await expect(page).toHaveURL(/\/admin$/)
  })

  test('la cuenta demo de cliente inicia sesión y entra a su cuenta', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Correo electrónico').fill(DEMO_CLIENT.email)
    await page.getByLabel('Contraseña', { exact: true }).fill(DEMO_CLIENT.password)
    await page.getByRole('button', { name: 'Ingresar' }).click()
    await expect(page).toHaveURL(/\/mi-cuenta$/)
    await expect(page.getByRole('heading', { name: 'Datos personales' })).toBeVisible()
    await expect(page.locator('#profile-email')).toHaveValue(DEMO_CLIENT.email)
  })
})
