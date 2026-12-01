import { describe, expect, it } from 'vitest'
import { uploadPhotos } from '../../src/api/uploads'
import { filesOrigin, maintenanceRequest } from '../support/data'
import { FakePortalApi } from '../support/fakePortalApi'
import { photo } from '../support/renderPortal'

describe('photo uploads', () => {
  it('asks for a ticket, sends the file straight to storage and confirms it', async () => {
    const api = new FakePortalApi().install()
    api.requests = [maintenanceRequest()]

    const summary = await uploadPhotos('request-1', 'REPORT', [photo('gotera.png', 'image/png')])

    expect(summary).toEqual({ uploaded: 1, failures: [] })
    expect(api.calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'POST /uploads',
      `PUT ${filesOrigin}/techo-files/attachment-1`,
      'POST /uploads/attachment-1/confirmation',
    ])
    const [ticket, storage, confirmation] = api.calls
    expect(ticket.body).toEqual({ requestId: 'request-1', kind: 'REPORT', fileName: 'gotera.png', contentType: 'image/png' })
    expect([...storage.headers.keys()]).toEqual(['content-type'])
    expect(storage.init.credentials).toBe('omit')
    expect(confirmation.body).toEqual({ requestId: 'request-1' })
  })

  it('continues after a failed file and never confirms what storage rejected', async () => {
    const api = new FakePortalApi().install()
    api.requests = [maintenanceRequest()]
    api.rejectedFileNames.add('mala.jpg')

    const summary = await uploadPhotos('request-1', 'REPORT', [photo('mala.jpg'), photo('buena.jpg'), photo('nota.gif', 'image/gif')])

    expect(summary.uploaded).toBe(1)
    expect(summary.failures.map((failure) => failure.fileName)).toEqual(['mala.jpg', 'nota.gif'])
    expect(api.callsTo('POST', /confirmation$/)).toHaveLength(1)
    expect(api.callsTo('POST', '/uploads')).toHaveLength(2)
  })
})
