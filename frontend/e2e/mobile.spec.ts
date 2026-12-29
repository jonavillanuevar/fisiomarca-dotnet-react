import { expect, test } from '@playwright/test'
import {
  DEMO_ADMIN,
  expectNoHorizontalOverflow,
  login,
  widenReservationRange,
} from './helpers'

test.describe('Experiencia móvil (390 × 844)', () => {
  test('web pública: menú móvil y catálogo sin desbordes', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Recupera tu movimiento')
    await expectNoHorizontalOverflow(page)

    // Con el carrito vacío no hay acceso a Carrito en el menú móvil.
    await expect(page.getByRole('link', { name: /Carrito de servicios/ })).toHaveCount(0)

    await page.getByRole('button', { name: 'Abrir menú' }).click()
    const menu = page.locator('#menu-movil')
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Contacto', exact: true }).click()
    await expect(page).toHaveURL(/\/contacto$/)
    await expect(menu).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Conversemos sobre')
    await expect(page.locator('#contact-name')).toBeVisible()
    await expectNoHorizontalOverflow(page)

    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Servicios', exact: true }).click()
    await expect(page).toHaveURL(/\/servicios$/)
    await expect(menu).toBeHidden()

    await expect(page.locator('main article')).toHaveCount(14)
    await expectNoHorizontalOverflow(page)

    // Al agregar un servicio, el carrito aparece en la barra superior.
    await page.getByRole('button', { name: 'Agregar Descarga muscular al carrito' }).click()
    await expect(page.getByRole('link', { name: 'Carrito de servicios (1)' })).toBeVisible()

    await page.goto('/nosotros')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cuidamos tu movimiento')
    await expect(page.getByRole('heading', { name: 'Nuestra sede en Los Olivos.' })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })

  test('panel: drawer, reservas en tarjetas con paginación y clientes', async ({ page }) => {
    await login(page, DEMO_ADMIN.email, DEMO_ADMIN.password)
    await expect(page).toHaveURL(/\/admin$/)
    await expectNoHorizontalOverflow(page)

    // Abrir el drawer y navegar a Reservas.
    await page.getByRole('button', { name: 'Abrir menú del panel' }).click()
    const drawer = page.getByRole('dialog', { name: 'Menú del panel' })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('link', { name: 'Reservas', exact: true }).click()
    await expect(page).toHaveURL(/\/admin\/reservas$/)
    await expect(drawer).toBeHidden()

    const pagination = page.locator('nav[aria-label="Paginación"]')
    await widenReservationRange(page)
    await expect(pagination).toContainText(/Mostrando 1–10 de \d+ citas/)
    // En móvil se muestran tarjetas (no la tabla de escritorio).
    await expect(page.locator('main table')).toBeHidden()
    await expect(page.locator('main article')).toHaveCount(10)
    await expectNoHorizontalOverflow(page)

    await pagination.getByRole('button', { name: 'Página 2', exact: true }).click()
    await expect(pagination).toContainText(/Mostrando 11–20 de \d+ citas/)
    await expect(page.locator('main article')).toHaveCount(10)
    await expectNoHorizontalOverflow(page)

    // Clientes desde el drawer: listado en tarjetas y búsqueda.
    await page.getByRole('button', { name: 'Abrir menú del panel' }).click()
    await page
      .getByRole('dialog', { name: 'Menú del panel' })
      .getByRole('link', { name: 'Clientes', exact: true })
      .click()
    await expect(page).toHaveURL(/\/admin\/clientes$/)
    await expect(page.locator('#clients-search')).toBeVisible()
    await expect(pagination).toContainText(/Mostrando 1–10 de \d+ clientes/)

    await page.locator('#clients-search').fill('jorge.mendoza@demo.com')
    await expect(pagination).toContainText('Mostrando 1–1 de 1 cliente')
    await expect(page.locator('main article')).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Jorge Mendoza Salazar' })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })
})
