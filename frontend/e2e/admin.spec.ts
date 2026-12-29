import { expect, test } from '@playwright/test'
import {
  DEMO_ADMIN,
  goToAdminSection,
  login,
  uniqueSuffix,
  widenReservationRange,
} from './helpers'

const pagination = (page: import('@playwright/test').Page) =>
  page.locator('nav[aria-label="Paginación"]')

test.describe('Panel de administración', () => {
  test('dashboard, tema oscuro, reservas con paginación/filtros/exportación', async ({ page }) => {
    await login(page, DEMO_ADMIN.email, DEMO_ADMIN.password)
    await expect(page).toHaveURL(/\/admin$/)

    // Dashboard: KPIs, gráficas Chart.js y FullCalendar cargados.
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
    await expect(page.getByText('Ingresos (S/)').first()).toBeVisible()
    await expect(page.getByText('Cobrado (S/)').first()).toBeVisible()
    await expect(page.locator('main canvas')).toHaveCount(2)
    await expect(page.locator('.fc').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Próximas 24 horas' })).toBeVisible()

    // Tema oscuro persistente entre recargas y vuelta al tema claro.
    await page.getByRole('button', { name: 'Modo claro. Cambiar a modo oscuro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-admin-theme', 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-admin-theme', 'dark')
    await page.getByRole('button', { name: 'Modo oscuro. Cambiar a modo claro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-admin-theme', 'light')

    // Reservas: página 1 → página 2 → filtro vuelve a la página 1.
    await goToAdminSection(page, 'Reservas')
    await expect(page).toHaveURL(/\/admin\/reservas$/)
    await widenReservationRange(page)
    await expect(pagination(page)).toContainText(/Mostrando 1–10 de \d+ citas/)
    await expect(page.locator('main table tbody tr')).toHaveCount(10)

    await pagination(page).getByRole('button', { name: 'Página 2', exact: true }).click()
    await expect(pagination(page)).toContainText(/Mostrando 11–20 de \d+ citas/)
    await expect(pagination(page).locator('[aria-current="page"]')).toHaveText('2')
    await expect(page.locator('main table tbody tr')).toHaveCount(10)

    await page.selectOption('#reservations-status', 'Programada')
    await expect(pagination(page)).toContainText(/Mostrando 1–\d+ de \d+ citas/)
    await expect(pagination(page).locator('[aria-current="page"]')).toHaveText('1')

    // Exportación PDF con los filtros activos (incluye todas las páginas, no solo la visible).
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exportar PDF' }).click(),
    ])
    expect(download.suggestedFilename()).toMatch(/^reservas-fisiomarca-.*\.pdf$/)
    await expect(
      page.getByText('Reporte PDF generado con los filtros activos.'),
    ).toBeVisible()
  })

  test('servicios (crear y desactivar), clientes, reportes y configuración', async ({ page }) => {
    await login(page, DEMO_ADMIN.email, DEMO_ADMIN.password)
    await expect(page).toHaveURL(/\/admin$/)

    // Servicios: paginación de 9, alta y desactivación.
    await goToAdminSection(page, 'Servicios')
    await expect(page).toHaveURL(/\/admin\/servicios$/)
    await expect(pagination(page)).toContainText(/Mostrando 1–9 de \d+ servicios/)
    await expect(page.locator('main table tbody tr')).toHaveCount(9)

    const serviceName = `AAA E2E ${uniqueSuffix()}`
    await page.getByRole('button', { name: 'Nuevo servicio' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Agregar al catálogo' })).toBeVisible()
    await page.locator('#service-name').fill(serviceName)
    await page.locator('#service-price').fill('77')
    await expect(page.locator('#service-category option').nth(1)).toBeAttached()
    await page.selectOption('#service-category', { index: 1 })
    await page.locator('#service-description').fill('Servicio temporal creado por la prueba E2E.')
    await dialog.getByRole('button', { name: 'Crear servicio' }).click()
    await expect(page.getByText(`“${serviceName}” se creó correctamente.`)).toBeVisible()

    const newRow = page.locator('main table tbody tr', { hasText: serviceName })
    await expect(newRow).toBeVisible()
    await expect(newRow).toContainText('Activo')
    await newRow.getByRole('button', { name: 'Desactivar' }).click()
    await expect(newRow).toContainText('Inactivo')
    await expect(page.getByText(/se desactivó; se oculta del catálogo público/)).toBeVisible()

    // Clientes: paginación y búsqueda con retardo que vuelve a la página 1.
    await goToAdminSection(page, 'Clientes')
    await expect(page).toHaveURL(/\/admin\/clientes$/)
    await expect(pagination(page)).toContainText(/Mostrando 1–10 de \d+ clientes/)
    await expect(page.locator('main table tbody tr')).toHaveCount(10)

    await page.locator('#clients-search').fill('lucia.ramirez@demo.com')
    await expect(pagination(page)).toContainText('Mostrando 1–1 de 1 cliente')
    await expect(page.locator('main table tbody tr')).toHaveCount(1)
    await expect(page.locator('main table tbody tr')).toContainText('Lucía Ramírez Torres')

    await page.locator('#clients-search').fill('')
    await expect(pagination(page)).toContainText(/Mostrando 1–10 de \d+ clientes/)
    await expect(page.locator('main table tbody tr')).toHaveCount(10)

    // Reportes: descarga de Excel con el resumen del rango.
    await goToAdminSection(page, 'Reportes')
    await expect(page).toHaveURL(/\/admin\/reportes$/)
    await expect(page.getByRole('heading', { name: 'Reporte PDF' })).toBeVisible()
    const [excelDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Descargar Excel' }).click(),
    ])
    expect(excelDownload.suggestedFilename()).toMatch(/^reservas-fisiomarca-.*\.xlsx$/)
    await expect(page.getByText('Reporte Excel descargado correctamente.')).toBeVisible()

    // Configuración: datos del administrador demo.
    await goToAdminSection(page, 'Configuración')
    await expect(page).toHaveURL(/\/admin\/configuracion$/)
    await expect(page.locator('#admin-full-name')).not.toHaveValue('')
    await expect(page.locator('#admin-email')).toHaveValue(DEMO_ADMIN.email)
  })
})
