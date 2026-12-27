import { expect, test } from '@playwright/test'

test.describe('Web pública', () => {
  test('portada, catálogo con filtros, nosotros y 404', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Recupera tu movimiento')

    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Servicios', exact: true })
      .first()
      .click()
    await expect(page).toHaveURL(/\/servicios$/)

    const cards = page.locator('main article')
    await expect(cards).toHaveCount(14)

    // Búsqueda con retardo: URL + 5 resultados (CA-CAT-03 / CA-CAT-06).
    await page.locator('#buscar-servicio').fill('masaje')
    await expect(page).toHaveURL(/[?&]q=masaje/)
    await expect(cards).toHaveCount(5)
    await expect(page.locator('main article h3')).toHaveText([
      'Descarga muscular',
      'Masaje descontracturante',
      'Masaje reductor',
      'Masaje relajante',
      'Piedras calientes',
    ])

    // Limpiar filtros devuelve los 14 servicios.
    await page.getByRole('button', { name: 'Limpiar', exact: true }).click()
    await expect(cards).toHaveCount(14)
    await expect(page).not.toHaveURL(/[?&]q=/)

    // Filtro por categoría (CA-CAT-02).
    await page
      .getByRole('group', { name: 'Filtrar por categoría' })
      .getByRole('button', { name: 'Neurología Funcional' })
      .click()
    await expect(cards).toHaveCount(2)
    await expect(page.locator('main article h3')).toHaveText([
      'Parálisis facial',
      'Rehabilitación de ACV',
    ])

    // Precio máximo por URL (CA-CAT-04): solo servicios de hasta S/ 60.
    await page.goto('/servicios?precio=60')
    await expect(cards).toHaveCount(3)
    await expect(page.locator('main article h3')).toHaveText([
      'Descarga muscular',
      'Vendaje neuromuscular',
      'Ventosas terapéuticas',
    ])

    await page.goto('/nosotros')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cuidamos tu movimiento')

    await page.goto('/ruta-que-no-existe')
    await expect(page.getByText('404').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Volver al inicio' })).toBeVisible()
  })

  test('login valida campos vacíos y muestra error con credenciales inválidas', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Ingresar' }).click()
    await expect(page.getByText('Ingresa tu correo electrónico.')).toBeVisible()
    await expect(page.getByText('Ingresa tu contraseña.')).toBeVisible()

    await page.getByLabel('Correo electrónico').fill(`nadie.${Date.now()}@demo.com`)
    await page.getByLabel('Contraseña', { exact: true }).fill('Incorrecta123')
    await page.getByRole('button', { name: 'Ingresar' }).click()
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})
