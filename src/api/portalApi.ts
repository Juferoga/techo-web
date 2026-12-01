import { request } from './http'
import type {
  Attachment,
  Home,
  Invoice,
  InvoiceDetail,
  InvoiceStatus,
  Lease,
  LeaseDetail,
  MaintenanceRequest,
  NewMaintenanceRequest,
  NewPayment,
  NewUpload,
  Page,
  PaymentResult,
  Receipt,
  RequestDetail,
  Session,
  TelegramLink,
  UploadTicket,
} from './types'

export const pageSize = 10

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(name, String(value))
  }
  return `?${search.toString()}`
}

const segment = encodeURIComponent

export const portalApi = {
  session: (signal?: AbortSignal) => request<Session>('/session', { signal }),
  home: (signal?: AbortSignal) => request<Home>('/home', { signal }),
  leases: (page: number, size = pageSize, signal?: AbortSignal) =>
    request<Page<Lease>>(`/leases${query({ page, size })}`, { signal }),
  lease: (id: string, signal?: AbortSignal) => request<LeaseDetail>(`/leases/${segment(id)}`, { signal }),
  invoices: (page: number, status?: InvoiceStatus, signal?: AbortSignal) =>
    request<Page<Invoice>>(`/invoices${query({ page, size: pageSize, status })}`, { signal }),
  invoice: (id: string, signal?: AbortSignal) =>
    request<InvoiceDetail>(`/invoices/${segment(id)}`, { signal }),
  pay: (payment: NewPayment, idempotencyKey: string) =>
    request<PaymentResult>('/payments', {
      method: 'POST',
      body: payment,
      headers: { 'Idempotency-Key': `"${idempotencyKey}"` },
    }),
  receipt: (paymentId: string, signal?: AbortSignal) =>
    request<Receipt>(`/payments/${segment(paymentId)}/receipt`, { signal }),
  maintenanceRequests: (page: number, signal?: AbortSignal) =>
    request<Page<MaintenanceRequest>>(`/maintenance-requests${query({ page, size: pageSize })}`, { signal }),
  maintenanceRequest: (id: string, signal?: AbortSignal) =>
    request<RequestDetail>(`/maintenance-requests/${segment(id)}`, { signal }),
  createMaintenanceRequest: (body: NewMaintenanceRequest) =>
    request<RequestDetail>('/maintenance-requests', { method: 'POST', body }),
  startRequest: (id: string) =>
    request<RequestDetail>(`/maintenance-requests/${segment(id)}/start`, { method: 'POST' }),
  closeRequest: (id: string, closingNotes: string) =>
    request<RequestDetail>(`/maintenance-requests/${segment(id)}/closure`, {
      method: 'POST',
      body: { closingNotes },
    }),
  cancelRequest: (id: string) =>
    request<void>(`/maintenance-requests/${segment(id)}`, { method: 'DELETE' }),
  createUpload: (body: NewUpload) => request<UploadTicket>('/uploads', { method: 'POST', body }),
  confirmUpload: (attachmentId: string, requestId: string) =>
    request<Attachment>(`/uploads/${segment(attachmentId)}/confirmation`, {
      method: 'POST',
      body: { requestId },
    }),
  createTelegramLink: () => request<TelegramLink>('/telegram-links', { method: 'POST' }),
}
