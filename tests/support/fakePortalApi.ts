import { vi } from 'vitest'
import type {
  AttachmentKind,
  InvoiceDetail,
  LeaseDetail,
  Page,
  Payment,
  PaymentResult,
  Receipt,
  RequestDetail,
  RequestStatus,
  Session,
} from '../../src/api/types'
import { filesOrigin, sessionFor, summaryOf } from './data'

export interface Call {
  method: string
  path: string
  search: URLSearchParams
  headers: Headers
  body: unknown
  init: RequestInit
}

type Fault = 'network' | 'lost-response' | Response

export function problem(status: number, title: string, detail: string, errors: { field: string; message: string }[] = []) {
  return new Response(
    JSON.stringify({ type: 'about:blank', title, status, detail, instance: '/test', code: 'TEST', requestId: 'req-123', errors }),
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

interface Attachment {
  id: string
  requestId: string
  kind: AttachmentKind
  contentType: string
  stored: boolean
}

export class FakePortalApi {
  session: Session = sessionFor('inquilinos')
  leases: LeaseDetail[] = []
  invoices: InvoiceDetail[] = []
  requests: RequestDetail[] = []
  receipts = new Map<string, Receipt>()
  calls: Call[] = []
  paymentsRegistered = 0
  linkExpiresInMillis = 600000
  rejectedFileNames = new Set<string>()
  private faults = new Map<string, Fault[]>()
  private idempotency = new Map<string, { body: string; result: PaymentResult }>()
  private attachments: Attachment[] = []

  failOnce(route: string, fault: Fault) {
    this.faults.set(route, [...(this.faults.get(route) ?? []), fault])
  }

  callsTo(method: string, path: string | RegExp): Call[] {
    return this.calls.filter(
      (call) => call.method === method && (typeof path === 'string' ? call.path === path : path.test(call.path)),
    )
  }

  install(): this {
    vi.stubGlobal('fetch', (input: string, init: RequestInit = {}) => this.handle(input, init))
    return this
  }

  private async handle(input: string, init: RequestInit): Promise<Response> {
    const url = new URL(input, 'https://portal.example.test')
    const method = init.method ?? 'GET'
    const storage = url.origin === filesOrigin
    const path = storage ? url.href : url.pathname.replace(/^\/api/, '')
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    this.calls.push({ method, path, search: url.searchParams, headers: new Headers(init.headers), body, init })
    if (storage) return this.store(url, body as File)

    const route = `${method} ${path}`
    const fault = this.faults.get(route)?.shift()
    if (fault === 'network') throw new TypeError('Failed to fetch')
    if (fault instanceof Response) return fault
    const response = this.route(route, url.searchParams, new Headers(init.headers), body)
    if (fault === 'lost-response') throw new TypeError('Failed to fetch')
    return response
  }

  private store(url: URL, file: File): Response {
    if (this.rejectedFileNames.has(file.name)) return new Response(null, { status: 403 })
    const attachment = this.attachments.find((candidate) => url.pathname.endsWith(candidate.id))
    if (attachment) attachment.stored = true
    return new Response(null, { status: 200 })
  }

  private page<T>(items: T[], search: URLSearchParams): Page<T> {
    const page = Number(search.get('page') ?? 0)
    const size = Number(search.get('size') ?? 20)
    return { items: items.slice(page * size, (page + 1) * size), page, size, total: items.length }
  }

  private route(route: string, search: URLSearchParams, headers: Headers, body: any): Response {
    const [method, path] = route.split(' ')
    const [, resource, id, action] = path.split('/')
    const notFound = () => problem(404, 'No encontrado', 'El recurso no existe.')

    if (route === 'GET /session') return json(this.session)
    if (route === 'GET /home') return this.home()
    if (resource === 'leases' && method === 'GET') {
      if (!id) return json(this.page(this.leases, search))
      const found = this.leases.find((candidate) => candidate.id === id)
      return found ? json(found) : notFound()
    }
    if (resource === 'invoices' && method === 'GET') {
      if (!id) {
        const status = search.get('status')
        return json(this.page(this.invoices.filter((item) => !status || item.status === status).map(summaryOf), search))
      }
      const found = this.invoices.find((candidate) => candidate.id === id)
      return found ? json(found) : notFound()
    }
    if (route === 'POST /payments') return this.pay(headers.get('Idempotency-Key'), body)
    if (resource === 'payments' && action === 'receipt') {
      const receipt = this.receipts.get(id)
      return receipt ? json(receipt) : notFound()
    }
    if (resource === 'maintenance-requests') return this.maintenance(method, id, action, search, body)
    if (route === 'POST /uploads') {
      const attachment = {
        id: `attachment-${this.attachments.length + 1}`,
        requestId: body.requestId,
        kind: body.kind,
        contentType: body.contentType,
        stored: false,
      }
      this.attachments.push(attachment)
      return json({ attachmentId: attachment.id, uploadUrl: `${filesOrigin}/techo-files/${attachment.id}`, expiresAt: '2026-12-01T20:00:00Z' }, 201)
    }
    if (resource === 'uploads' && action === 'confirmation') return this.confirm(id, body)
    if (route === 'POST /telegram-links') {
      return json({ code: 'ABC234', expiresAt: new Date(Date.now() + this.linkExpiresInMillis).toISOString() }, 201)
    }
    return notFound()
  }

  private home(): Response {
    const open = this.requests.filter((item) => !['CLOSED', 'CANCELLED'].includes(item.status))
    const pending = this.invoices.filter((item) => item.pendingAmount > 0)
    const tenant = this.session.groups.includes('inquilinos')
    return json({
      balance: tenant
        ? {
            tenantUserId: this.session.userId,
            pendingAmount: pending.reduce((sum, item) => sum + item.pendingAmount, 0),
            overdueAmount: 0,
            openInvoices: pending.length,
            nextDueDate: pending[0]?.dueDate,
          }
        : undefined,
      leases: this.leases,
      openRequests: open,
      pendingInvoices: pending.map(summaryOf),
    })
  }

  private pay(header: string | null, body: any): Response {
    if (!header) return problem(400, 'Solicitud incorrecta', 'Falta la llave de idempotencia.')
    const serialized = JSON.stringify(body)
    const previous = this.idempotency.get(header)
    if (previous) {
      return previous.body === serialized
        ? json(previous.result, 201)
        : problem(422, 'Contenido no procesable', 'La llave ya se usó con otros datos.')
    }
    const invoice = this.invoices.find((candidate) => candidate.id === body.invoiceId)
    if (!invoice) return problem(404, 'No encontrado', 'La cuenta no existe.')
    if (body.amount > invoice.pendingAmount) {
      return problem(422, 'Contenido no procesable', 'El valor supera el saldo.', [
        { field: 'amount', message: 'Supera el saldo de la cuenta.' },
      ])
    }
    this.paymentsRegistered += 1
    const payment: Payment = {
      id: `payment-${this.paymentsRegistered}`,
      invoiceId: invoice.id,
      amount: body.amount,
      method: body.method,
      paidAt: '2026-12-01T15:00:00Z',
    }
    invoice.payments.push(payment)
    invoice.paidAmount += body.amount
    invoice.pendingAmount -= body.amount
    invoice.status = invoice.pendingAmount === 0 ? 'PAID' : 'PARTIAL'
    const number = `TECHO-2026-${String(this.paymentsRegistered).padStart(6, '0')}`
    this.receipts.set(payment.id, { id: `receipt-${payment.id}`, paymentId: payment.id, number, status: 'REQUESTED' })
    const result: PaymentResult = {
      payment,
      invoice: { status: invoice.status, pendingAmount: invoice.pendingAmount },
      receipt: { id: `receipt-${payment.id}`, number, status: 'REQUESTED' },
    }
    this.idempotency.set(header, { body: serialized, result })
    return json(result, 201)
  }

  private maintenance(method: string, id: string | undefined, action: string | undefined, search: URLSearchParams, body: any): Response {
    if (method === 'GET' && !id) return json(this.page(this.requests, search))
    if (method === 'POST' && !id) {
      const created: RequestDetail = {
        ...body,
        id: `request-${this.requests.length + 1}`,
        unitId: 'unit-1',
        tenantUserId: this.session.userId,
        ownerUserId: 'propietario.demo',
        technicianUserId: null,
        status: 'OPEN',
        channel: 'web',
        createdAt: '2026-12-01T14:00:00Z',
        attachments: [],
        history: [{ toStatus: 'OPEN', changedBy: this.session.userId, changedAt: '2026-12-01T14:00:00Z' }],
      }
      this.requests.push(created)
      return json(created, 201)
    }
    const found = this.requests.find((candidate) => candidate.id === id)
    if (!found) return problem(404, 'No encontrado', 'La solicitud no existe.')
    if (method === 'GET') return json(found)
    if (method === 'DELETE') {
      if (!this.move(found, ['OPEN', 'ASSIGNED'], 'CANCELLED')) return this.conflict()
      return new Response(null, { status: 204 })
    }
    if (action === 'start') {
      return this.move(found, ['ASSIGNED'], 'IN_PROGRESS') ? json(found) : this.conflict()
    }
    if (action === 'closure') {
      if (!found.attachments.some((attachment) => attachment.kind === 'EVIDENCE')) {
        return problem(422, 'Contenido no procesable', 'Falta una evidencia confirmada.')
      }
      if (!this.move(found, ['IN_PROGRESS'], 'CLOSED')) return this.conflict()
      found.closingNotes = body.closingNotes
      return json(found)
    }
    return problem(404, 'No encontrado', 'La ruta no existe.')
  }

  private conflict(): Response {
    return problem(409, 'Conflicto', 'La solicitud ya cambió de estado.')
  }

  private move(request: RequestDetail, from: RequestStatus[], to: RequestStatus): boolean {
    if (!from.includes(request.status)) return false
    request.history.push({ fromStatus: request.status, toStatus: to, changedBy: this.session.userId, changedAt: `2026-12-01T16:0${request.history.length}:00Z` })
    request.status = to
    return true
  }

  private confirm(id: string, body: any): Response {
    const attachment = this.attachments.find((candidate) => candidate.id === id)
    if (!attachment || attachment.requestId !== body?.requestId || !attachment.stored) {
      return problem(422, 'Contenido no procesable', 'El archivo no existe.')
    }
    const confirmed = {
      id,
      kind: attachment.kind,
      contentType: attachment.contentType,
      url: `${filesOrigin}/techo-files/${id}?signature=demo`,
    }
    this.requests.find((candidate) => candidate.id === attachment.requestId)?.attachments.push(confirmed)
    return json(confirmed)
  }
}
