import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { maintenanceRequest, sessionFor } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { photo, renderPortal } from '../../support/renderPortal'

function technicianApi(status: 'ASSIGNED' | 'IN_PROGRESS') {
  const api = new FakePortalApi().install()
  api.session = sessionFor('tecnicos')
  api.requests = [maintenanceRequest({ status, technicianUserId: 'tecnico.demo' })]
  return api
}

const history = () => within(screen.getByRole('region', { name: 'Historial de estados' }))

describe('technician maintenance', () => {
  it('starts the work, uploads evidence and closes the request', async () => {
    const api = technicianApi('ASSIGNED')
    const { user } = await renderPortal('/mantenimiento')
    await user.click(await screen.findByRole('link', { name: 'Plomería: Unidad unit-1' }))

    await user.click(await screen.findByRole('button', { name: 'Iniciar trabajo' }))
    expect(await screen.findByText('Iniciaste el trabajo.')).toBeTruthy()
    expect(history().getByText('En curso')).toBeTruthy()

    await user.upload(screen.getByLabelText('Fotos de evidencia'), photo('arreglo.jpg'))
    await user.click(screen.getByRole('button', { name: 'Subir fotos' }))
    expect(await screen.findByRole('img', { name: /Evidencia, foto 1/ })).toBeTruthy()

    await user.type(screen.getByLabelText('Notas de cierre'), 'Se cambió el sifón')
    await user.click(screen.getByRole('button', { name: 'Cerrar solicitud' }))

    expect(await screen.findByText('Cerraste la solicitud.')).toBeTruthy()
    expect(history().getByText('Cerrada')).toBeTruthy()
    expect(api.callsTo('POST', '/uploads')[0].body).toMatchObject({ kind: 'EVIDENCE' })
    expect(api.callsTo('POST', '/maintenance-requests/request-1/closure')[0].body).toEqual({ closingNotes: 'Se cambió el sifón' })
    expect(api.callsTo('GET', '/leases')).toHaveLength(0)
  })

  it('does not close without notes and evidence', async () => {
    const api = technicianApi('IN_PROGRESS')
    const { user } = await renderPortal('/mantenimiento/request-1')

    await user.click(await screen.findByRole('button', { name: 'Cerrar solicitud' }))

    expect(screen.getByText('Escribe las notas de cierre.')).toBeTruthy()
    expect(screen.getByText('Antes de cerrar, sube al menos una foto como evidencia.')).toBeTruthy()
    expect(api.callsTo('POST', /closure$/)).toHaveLength(0)
  })

  it('shows a conflict and reloads the current state', async () => {
    const api = technicianApi('ASSIGNED')
    const { user } = await renderPortal('/mantenimiento/request-1')
    const start = await screen.findByRole('button', { name: 'Iniciar trabajo' })
    api.requests[0].status = 'IN_PROGRESS'

    await user.click(start)

    expect((await screen.findByRole('alert')).textContent).toContain('La solicitud ya cambió de estado.')
    expect(await screen.findByLabelText('Notas de cierre')).toBeTruthy()
  })
})
