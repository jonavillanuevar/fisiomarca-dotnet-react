import { expect, test } from '@playwright/test'

test.describe('Web pública', () => {
  test('portada, catálogo con filtros, nosotros con sede única, contacto y 404', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Recupera tu movimiento')

    const mainNav = page.getByRole('navigation', { name: 'Navegación principal' })
    const hero = page.locator('main section').first()

    // En la portada "Reservar cita" aparece una sola vez (en el hero), no repetido en la barra superior.
    await expect(hero.getByRole('link', { name: 'Reservar cita' })).toHaveCount(1)
    await expect(mainNav.getByRole('link', { name: 'Reservar cita' })).toHaveCount(0)
    // La duración se menciona una sola vez en el hero: en la franja inferior, no en la descripción.
    await expect(hero.getByText('sesiones de 45 minutos')).toHaveCount(1)
    // Los Olivos se menciona una sola vez en el hero (chip superior), no debajo de los botones.
    await expect(hero.getByText('Los Olivos')).toHaveCount(1)
    // El titular de Servicios no debe recortar los descendentes de letras como la "g" de "lugar".
    const servicesHeading = page.getByRole('heading', { name: /en un solo lugar/i })
    expect(
      await servicesHeading.evaluate((el) => getComputedStyle(el.parentElement as HTMLElement).clipPath),
    ).toBe('none')

    // El botón flotante de WhatsApp sigue visible al hacer scroll hasta abajo.
    const whatsapp = page.getByRole('link', { name: 'Escribir a FisioMarca por WhatsApp' })
    await expect(whatsapp).toHaveAttribute('href', /wa\.me\/51923153028/)
    await expect(whatsapp.locator('svg')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(whatsapp).toBeInViewport()
    await page.evaluate(() => window.scrollTo(0, 0))

    // La portada ya no incluye la sección de contacto (es una página propia).
    await expect(page.locator('#contacto')).toHaveCount(0)
    await expect(mainNav.getByRole('link', { name: 'Contacto', exact: true })).toHaveAttribute(
      'href',
      '/contacto',
    )
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'Contacto', exact: true })).toHaveAttribute(
      'href',
      '/contacto',
    )
    // Pie minimalista: solo logo, redes y enlaces; sin descripción ni botón repetido de reserva.
    await expect(footer.getByRole('link', { name: 'Instagram' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Reservar cita' })).toHaveCount(0)
    await expect(footer.getByText('Fisioterapia y rehabilitación · Los Olivos')).toHaveCount(0)
    // Crédito del desarrollador con enlace al repositorio.
    await expect(
      footer.getByRole('link', { name: 'Desarrollado por Jonathan Villanueva' }),
    ).toHaveAttribute('href', 'https://github.com/jonavillanuevar/fisiomarca-dotnet-react')

    // Sin servicios guardados, el carrito no aparece ni en el menú ni en el pie.
    await expect(page.getByRole('link', { name: /Carrito de servicios/ })).toHaveCount(0)
    await expect(footer.getByRole('link', { name: 'Carrito', exact: true })).toHaveCount(0)

    // Contacto: página propia con formulario que valida nombre y teléfono antes de abrir WhatsApp.
    await mainNav.getByRole('link', { name: 'Contacto', exact: true }).click()
    await expect(page).toHaveURL(/\/contacto$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Conversemos sobre')
    // En las demás páginas públicas el acceso "Reservar cita" sí sigue en la barra superior.
    await expect(mainNav.getByRole('link', { name: 'Reservar cita' })).toBeVisible()
    await expect(whatsapp).toBeVisible()
    await expect(page.locator('#contact-name')).toBeVisible()
    await page.getByRole('button', { name: 'Enviar por WhatsApp' }).click()
    await expect(page.getByText('Ingresa tu nombre y un teléfono de contacto')).toBeVisible()

    await mainNav.getByRole('link', { name: 'Servicios', exact: true }).click()
    await expect(page).toHaveURL(/\/servicios$/)

    const cards = page.locator('main article')
    await expect(cards).toHaveCount(14)

    // Todas las tarjetas (incluidas las últimas del catálogo) muestran su imagen sin quedarse en blanco.
    await expect
      .poll(async () =>
        page.locator('main article img').evaluateAll((imgs) =>
          imgs.filter((img) => {
            const image = img as HTMLImageElement
            return !image.complete || image.naturalWidth === 0
          }).length,
        ),
      )
      .toBe(0)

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

    // Nosotros muestra una sola sede (Los Olivos), sin el listado de distritos de la web antigua.
    await expect(page.getByRole('heading', { name: 'Nuestra sede en Los Olivos.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      /google\.com\/maps/,
    )
    await expect(page.getByText('Miraflores')).toHaveCount(0)
    await expect(page.getByText('Nuestras sedes')).toHaveCount(0)

    await page.goto('/ruta-que-no-existe')
    await expect(page.getByText('404').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Volver al inicio' })).toBeVisible()

    // Archivos para buscadores: se sirven como archivos reales (no como fallback de la SPA).
    const robots = await page.request.get('/robots.txt')
    expect(robots.ok()).toBeTruthy()
    expect(await robots.text()).toContain('Sitemap: https://fisiomarca.flyasp.net/sitemap.xml')
    // La tarjeta de vista previa y su imagen deben estar publicadas.
    expect(robots.headers()['x-powered-by']).toBeUndefined()
    const preview = await page.request.get('/images/og-fisiomarca.png')
    expect(preview.ok()).toBeTruthy()
    const home = await page.request.get('/')
    const homeHtml = await home.text()
    expect(homeHtml).toContain('property="og:image" content="https://fisiomarca.flyasp.net/images/og-fisiomarca.png"')
    expect(homeHtml).toContain('name="twitter:card" content="summary_large_image"')

    const sitemap = await page.request.get('/sitemap.xml')
    expect(sitemap.ok()).toBeTruthy()
    const sitemapXml = await sitemap.text()
    for (const path of ['/', '/servicios', '/nosotros', '/contacto']) {
      expect(sitemapXml).toContain(`<loc>https://fisiomarca.flyasp.net${path}</loc>`)
    }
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
