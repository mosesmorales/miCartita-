import { expect, test } from '@playwright/test'
import { LOG_MARKER, PASSWORD } from '../../support/admin-api.ts'
import { writableField } from '../../support/fields.ts'

test('someone new creates an account, leaves and comes back to their letters', async ({ page }, { project }) => {
  test.slow() // The envelope opens and closes several times.
  const email = `${LOG_MARKER}-${project.name}-${Date.now()}@example.com`
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = (name: string) => writableField(page, name)
  const mine = page.getByRole('heading', { name: 'Las cartas de Ana', exact: true })

  await test.step('create it from the home page', async () => {
    await page.goto('/')
    await page.getByRole('main').getByRole('link', { name: 'Crear mi cuenta' }).first().click()
    await field('Tu nombre').fill('Ana')
    await expect(page.getByText('De: Ana')).toBeVisible()
    await field('Correo').fill(email)
    await field('Contraseña').fill('corta')
    await button('Crear mi cuenta').click()
    await expect(page.getByText('La contraseña es demasiado corta')).toBeVisible()

    await field('Contraseña').fill(PASSWORD)
    await button('Crear mi cuenta').click()
    await expect(mine).toBeVisible()
  })

  await test.step('start with no letters, not even those of others', async () => {
    await expect(page.getByText('Todavía no hay ninguna.')).toBeVisible()
    await page.getByRole('link', { name: 'Nueva carta' }).click()
    await button('Texto vacío: ¿Para quién es?').click()
    await field('Texto').fill(`Querido Teo, ${LOG_MARKER}:`)
    await button('Listo').click()
    await expect(page.getByRole('status')).toHaveText('Guardada en tu cuenta')
  })

  await test.step('leave', async () => {
    await page.goto('/mis-cartas')
    await button('Salir').click()
    await expect(page).toHaveURL('/')
    await page.goto('/mis-cartas')
    await expect(page).toHaveURL('/entrar?next=/mis-cartas')
  })

  await test.step('come back', async () => {
    await field('Correo').fill(email.toUpperCase())
    await field('Contraseña').fill(`${PASSWORD}-equivocada`)
    await button('Entrar').click()
    await expect(page.getByRole('alert')).toBeVisible()

    await field('Contraseña').fill(PASSWORD)
    await button('Entrar').click()
    await expect(mine).toBeVisible()
    await expect(page.getByText(`Querido Teo, ${LOG_MARKER}:`)).toBeVisible()
  })
})
