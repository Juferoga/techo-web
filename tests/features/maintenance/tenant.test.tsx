import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lease, maintenanceRequest } from '../../support/data'
import { FakePortalApi, problem } from '../../support/fakePortalApi'
import { photo, renderPortal } from '../../support/renderPortal'

async function fillRequest(user: Awaited<ReturnType<typeof renderPortal>>['user']) {
  await user.selectOptions(await screen.findByLabelText('Categoría'), 'ELECTRICAL')
  await user.selectOptions(screen.getByLabelText('Prioridad'), 'HIGH')
  await user.type(screen.getByLabelText('Descripción'), 'No enciende la luz de la cocina')
}

const history = () => within(screen.getByRole('region', { name: 'Historial de estados' }))

describe('tenant maintenance', () => {
  it('creates a request with photos and shows it', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease(), lease({ id: 'lease-old', status: 'TERMINATED' })]
    const { user } = await renderPortal('/mantenimiento/nueva')
    await fillRequest(user)

    await user.upload(screen.getByLabelText('Fotos (opcional)'), [photo('uno.jpg'), photo('dos.webp', 'image/webp')])
    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }))

    expect(await screen.findByText('Creamos tu solicitud.')).toBeTruthy()
    expect(screen.getByText('Se subieron 2 fotos.')).toBeTruthy()
    expect(await screen.findAllByRole('img', { name: /Reporte, foto/ })).toHaveLength(2)
    expect(api.callsTo('POST', '/maintenance-requests')[0].body).toEqual({
      leaseId: 'lease-1',
      category: 'ELECTRICAL',
      priority: 'HIGH',
      description: 'No enciende la luz de la cocina',
    })
  })

  it('keeps the created request when a photo fails and says which one', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease()]
    api.rejectedFileNames.add('falla.jpg')
    const { user } = await renderPortal('/mantenimiento/nueva')
    await fillRequest(user)

    await user.upload(screen.getByLabelText('Fotos (opcional)'), photo('falla.jpg'))
    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }))

    expect(await screen.findByText(/falla\.jpg: El almacenamiento no recibió el archivo/)).toBeTruthy()
    expect(api.requests).toHaveLength(1)
  })

  it('validates the form and moves focus to the first missing field', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease()]
    const { user } = await renderPortal('/mantenimiento/nueva')

    await user.click(await screen.findByRole('button', { name: 'Crear solicitud' }))

    const category = screen.getByLabelText('Categoría')
    expect(document.activeElement).toBe(category)
    expect(category.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Describe qué pasa.')).toBeTruthy()
    expect(api.callsTo('POST', '/maintenance-requests')).toHaveLength(0)
  })

  it('shows field errors from the API and warns before repeating an uncertain request', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease()]
    api.failOnce('POST /maintenance-requests', problem(400, 'Solicitud incorrecta', 'Revisa los campos.', [{ field: 'description', message: 'Es muy corta.' }]))
    api.failOnce('POST /maintenance-requests', 'network')
    const { user } = await renderPortal('/mantenimiento/nueva')
    await fillRequest(user)

    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Descripción').getAttribute('aria-invalid')).toBe('true')

    await user.click(screen.getByRole('button', { name: 'Crear solicitud' }))
    expect(await screen.findByText(/revisa en Mantenimiento/)).toBeTruthy()
  })

  it('explains why a request cannot be created without an active lease', async () => {
    new FakePortalApi().install()

    await renderPortal('/mantenimiento/nueva')

    expect(await screen.findByText('No tienes contratos activos.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Crear solicitud' })).toBeNull()
  })

  it('cancels only after confirming', async () => {
    const api = new FakePortalApi().install()
    api.requests = [maintenanceRequest()]
    const { user } = await renderPortal('/mantenimiento/request-1')

    await user.click(await screen.findByRole('button', { name: 'Cancelar solicitud' }))
    await user.click(screen.getByRole('button', { name: 'No, conservar' }))
    expect(api.callsTo('DELETE', '/maintenance-requests/request-1')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Cancelar solicitud' }))
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Cancelaste la solicitud.')).toBeTruthy()
    expect(await history().findByText('Cancelada')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Tus acciones' })).toBeNull()
  })

  it('refreshes the state when the request changed elsewhere', async () => {
    const api = new FakePortalApi().install()
    api.requests = [maintenanceRequest({ status: 'ASSIGNED', technicianUserId: 'tecnico.demo' })]
    const { user } = await renderPortal('/mantenimiento/request-1')
    await user.click(await screen.findByRole('button', { name: 'Cancelar solicitud' }))
    api.requests[0] = maintenanceRequest({ status: 'CLOSED', closingNotes: 'Se cambió el empaque' })

    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Se cambió el empaque')).toBeTruthy()
  })

  it('adds more photos to an open request and rejects other formats', async () => {
    const api = new FakePortalApi().install()
    api.requests = [maintenanceRequest()]
    const { user } = await renderPortal('/mantenimiento/request-1')
    const input = await screen.findByLabelText('Agregar fotos del problema')

    await user.click(screen.getByRole('button', { name: 'Subir fotos' }))
    expect(screen.getByRole('alert').textContent).toContain('Elige al menos una foto.')

    await user.upload(input, photo('tres.png', 'image/png'))
    await user.click(screen.getByRole('button', { name: 'Subir fotos' }))

    expect(await screen.findByRole('img', { name: /Reporte, foto 1/ })).toBeTruthy()
    expect(screen.getByText('Se subió 1 foto.')).toBeTruthy()
  })
})
