import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../src/App'
import { academicNotice } from '../src/shared/Shell'
import { sessionFor } from './support/data'
import { FakePortalApi, problem } from './support/fakePortalApi'
import { renderPortal } from './support/renderPortal'

const menu = () =>
  within(screen.getByRole('navigation', { name: 'Principal' }))
    .getAllByRole('link')
    .map((link) => link.textContent)

describe('portal shell', () => {
  it('shows the academic notice and the university mark while loading and when ready', async () => {
    new FakePortalApi().install()
    window.history.pushState({}, '', '/')
    render(<App />)

    expect(screen.getByRole('status').textContent).toContain('Cargando')
    expect(screen.getByText(academicNotice)).toBeTruthy()

    await screen.findByRole('navigation', { name: 'Principal' })
    expect(screen.getByText(academicNotice)).toBeTruthy()
    expect(screen.getByRole('img', { name: 'U. Distrital' }).getAttribute('width')).toBe('128')
    expect(screen.getByText('Techo')).toBeTruthy()
  })

  it('offers to sign in again when there is no session', async () => {
    const api = new FakePortalApi().install()
    api.failOnce('GET /session', problem(401, 'No autenticado', 'Tu sesión no es válida.'))
    window.history.pushState({}, '', '/')
    render(<App />)

    expect((await screen.findByRole('alert')).textContent).toContain('Tu sesión no es válida.')
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(screen.getByText(academicNotice)).toBeTruthy()
  })

  it('lets the user retry when the portal API is unavailable', async () => {
    const api = new FakePortalApi().install()
    api.failOnce('GET /session', new Response('no disponible', { status: 502 }))
    window.history.pushState({}, '', '/')
    render(<App />)

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('navigation', { name: 'Principal' })).toBeTruthy()
  })

  it('explains that accounts outside the portal groups have no access', async () => {
    const api = new FakePortalApi().install()
    api.session = sessionFor('admins')
    window.history.pushState({}, '', '/')
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Sin acceso al portal' })).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).toBeNull()
    expect(screen.getByText(academicNotice)).toBeTruthy()
    expect(api.callsTo('GET', '/home')).toHaveLength(0)
  })

  it.each([
    ['inquilinos', ['Resumen', 'Mis contratos', 'Cuentas', 'Mantenimiento', 'Vincular Telegram']],
    ['propietarios', ['Resumen', 'Mis contratos', 'Cuentas', 'Mantenimiento', 'Vincular Telegram']],
    ['tecnicos', ['Resumen', 'Mantenimiento', 'Vincular Telegram']],
  ] as const)('builds the menu for %s', async (group, expected) => {
    const api = new FakePortalApi().install()
    api.session = sessionFor(group)

    await renderPortal('/')

    expect(menu()).toEqual(expected)
  })

  it('blocks a section that the role cannot use without calling its API', async () => {
    const api = new FakePortalApi().install()
    api.session = sessionFor('tecnicos')

    await renderPortal('/cuentas')

    expect(screen.getByRole('heading', { name: 'Sección no disponible' })).toBeTruthy()
    expect(api.callsTo('GET', '/invoices')).toHaveLength(0)
  })

  it('moves focus to the content and updates the title after navigating', async () => {
    new FakePortalApi().install()
    const { user } = await renderPortal('/')

    await user.click(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Cuentas' }))

    expect(document.activeElement).toBe(screen.getByRole('main'))
    expect(document.title).toBe('Cuentas de cobro | Techo')
    expect(await screen.findByText('Todavía no tienes cuentas de cobro.')).toBeTruthy()
  })

  it('answers unknown addresses with its own page', async () => {
    new FakePortalApi().install()

    await renderPortal('/no-existe')

    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeTruthy()
  })
})
