import { expect, test } from '@playwright/test'
import { DEMO_CLIENT, uniqueSuffix } from './helpers'

/** Fecha yyyy-MM-dd en Lima, N días hábiles después de hoy (siempre con ≥ 24 h de anticipación). */
function businessDateInput(daysAhead: number): string {
  const limaToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [year, month, day] = limaToday.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  let remaining = daysAhead

  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1)
    const weekday = date.getUTCDay()
    if (weekday !== 0 && weekday !== 6) remaining -= 1
  }

  return date.toISOString().slice(0, 10)
}

test.describe('Reserva del cliente', () => {
  test('carrito (2 servicios) → registro → checkout → pago Fake → mis reservas (cancelar con reembolso y reprogramar)', async ({
    page,
  }) => {
    const suffix = uniqueSuffix()
    const email = `e2e.cliente.${suffix}@demo.com`
    const password = 'Cliente1234'

    // 1) Catálogo: búsqueda "masaje" y dos servicios al carrito.
    await page.goto('/servicios?q=masaje')
    const cards = page.locator('main article')
    await expect(cards).toHaveCount(5)

    // Con el carrito vacío el acceso no aparece en el menú; aparece al agregar el primer servicio.
    await expect(page.getByRole('link', { name: /Carrito de servicios/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Agregar Descarga muscular al carrito' }).click()
    await page.getByRole('button', { name: 'Agregar Masaje relajante al carrito' }).click()
    await expect(
      page.getByRole('button', { name: 'Descarga muscular ya está en el carrito' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Masaje relajante ya está en el carrito' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Carrito de servicios (2)' }).first()).toBeVisible()
    // Con servicios guardados, el carrito también aparece en la navegación del pie.
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'Carrito', exact: true }),
    ).toBeVisible()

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

    // 4) Elegir una franja con más de 24 h de anticipación y pagar (proveedor Fake).
    const appointmentDate = businessDateInput(3)
    const availabilityResponse = page.waitForResponse(
      (candidate) =>
        candidate.url().includes('/api/appointments/availability') &&
        candidate.url().includes(`date=${appointmentDate}`) &&
        candidate.ok(),
    )
    await page.locator('#checkout-date').fill(appointmentDate)
    await availabilityResponse

    const slot = page.locator('main button[aria-pressed]:not([disabled])').first()
    await expect(slot).toBeVisible()
    await slot.click()
    await expect(page.locator('main button[aria-pressed="true"]')).toHaveCount(1)
    await page.locator('#checkout-notes').fill('Reserva creada por la prueba E2E')

    await page.getByRole('button', { name: 'Pagar y reservar' }).click()
    await expect(page).toHaveURL(/\/pago\/[^/]+$/)

    // 5) Pantalla de resultado: estado pendiente → simular pago aprobado con Fake.
    await expect(page.getByRole('heading', { name: 'Pago pendiente' })).toBeVisible()
    await expect(page.getByText('Importe total')).toBeVisible()
    await expect(page.getByText('S/ 130').first()).toBeVisible()
    await page.getByRole('button', { name: 'Simular pago aprobado' }).click()
    await expect(page.getByRole('heading', { name: '¡Pago aprobado!' })).toBeVisible()

    const confirmed = page.locator('main li', { hasText: 'Cita #' })
    await expect(confirmed).toHaveCount(2)
    await expect(page.locator('main li', { hasText: 'Descarga muscular' })).toBeVisible()
    await expect(page.locator('main li', { hasText: 'Masaje relajante' })).toBeVisible()
    await expect(page.locator('main li', { hasText: 'Programada' })).toHaveCount(2)

    // 6) Mis reservas: aparecen las dos citas pagadas.
    await page.getByRole('link', { name: 'Ver mis reservas' }).click()
    await expect(page).toHaveURL(/\/mis-reservas$/)

    const canceledArticle = page.locator('article', { hasText: 'Descarga muscular' })
    const rescheduledArticle = page.locator('article', { hasText: 'Masaje relajante' })
    await expect(canceledArticle).toBeVisible()
    await expect(rescheduledArticle).toBeVisible()
    await expect(canceledArticle.getByText('Pagado', { exact: true })).toBeVisible()

    // 7) Cancelar la primera cita con ≥ 24 h: devolución automática (reembolso parcial).
    await canceledArticle.getByRole('button', { name: 'Cancelar cita' }).click()
    await expect(canceledArticle.getByText(/Se devolverá automáticamente/)).toBeVisible()
    await canceledArticle.getByRole('button', { name: 'Sí, cancelar' }).click()
    await expect(page.getByText(/Se procesó la devolución automática/)).toBeVisible()
    await expect(canceledArticle.getByText('Cancelada', { exact: true })).toBeVisible()
    await expect(canceledArticle.getByText('Reembolso parcial', { exact: true })).toBeVisible()
    await expect(canceledArticle.getByText(/Reembolsado: S\//)).toBeVisible()

    // 8) Reprogramar la segunda cita: se conserva el servicio y el importe pagado.
    await rescheduledArticle.getByRole('button', { name: 'Reprogramar' }).click()
    await expect(
      rescheduledArticle.getByText(/Se conserva el servicio y el importe pagado/),
    ).toBeVisible()
    const rescheduleSlot = rescheduledArticle
      .locator('button[aria-pressed]:not([disabled])')
      .first()
    await expect(rescheduleSlot).toBeVisible()
    await rescheduleSlot.click()
    await rescheduledArticle.getByRole('button', { name: 'Guardar nueva fecha' }).click()
    await expect(
      page.getByText('Cita reprogramada correctamente. Se conserva el servicio y el importe pagado.'),
    ).toBeVisible()
    await expect(rescheduledArticle.getByText('Programada', { exact: true })).toBeVisible()
    await expect(rescheduledArticle.getByText('Reembolso parcial', { exact: true })).toBeVisible()

    // 9) La sesión y las citas persisten tras recargar (refresh token en cookie HttpOnly).
    await page.reload()
    await expect(rescheduledArticle).toBeVisible()
    await expect(rescheduledArticle.getByText('Programada', { exact: true })).toBeVisible()
    await expect(rescheduledArticle.getByText('Reembolso parcial', { exact: true })).toBeVisible()
    await expect(canceledArticle.getByText('Cancelada', { exact: true })).toBeVisible()

    // 10) Un cliente no puede entrar al panel.
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible()
    await expect(page).toHaveURL(/\/admin$/)
  })

  test('la cuenta demo de cliente inicia sesión y va al inicio', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Correo electrónico').fill(DEMO_CLIENT.email)
    await page.getByLabel('Contraseña', { exact: true }).fill(DEMO_CLIENT.password)
    await page.getByRole('button', { name: 'Ingresar' }).click()

    // Tras iniciar sesión, el cliente llega al inicio (no a su ficha personal).
    await expect(page).toHaveURL(/\/$/)

    // La ficha personal sigue accesible desde "Mi cuenta".
    await page.goto('/mi-cuenta')
    await expect(page.getByRole('heading', { name: 'Datos personales' })).toBeVisible()
    await expect(page.locator('#profile-email')).toHaveValue(DEMO_CLIENT.email)
  })
})
