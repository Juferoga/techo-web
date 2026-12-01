import type {
  AttachmentKind,
  Category,
  InvoiceItem,
  InvoiceStatus,
  LeaseDocument,
  LeaseStatus,
  MaintenanceRequest,
  PaymentMethod,
  Priority,
  ReceiptStatus,
  RequestStatus,
} from '../api/types'

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export interface StatusLabel {
  text: string
  tone: Tone
}

export const leaseStatuses: Record<LeaseStatus, StatusLabel> = {
  DRAFT: { text: 'Borrador', tone: 'neutral' },
  ACTIVE: { text: 'Activo', tone: 'success' },
  TERMINATED: { text: 'Terminado', tone: 'neutral' },
  EXPIRED: { text: 'Vencido', tone: 'warning' },
}

export const invoiceStatuses: Record<InvoiceStatus, StatusLabel> = {
  PENDING: { text: 'Pendiente', tone: 'warning' },
  PARTIAL: { text: 'Pago parcial', tone: 'info' },
  PAID: { text: 'Pagada', tone: 'success' },
  OVERDUE: { text: 'En mora', tone: 'danger' },
}

export const receiptStatuses: Record<ReceiptStatus, StatusLabel> = {
  REQUESTED: { text: 'En preparación', tone: 'info' },
  READY: { text: 'Listo', tone: 'success' },
  FAILED: { text: 'Fallido', tone: 'danger' },
}

export const requestStatuses: Record<RequestStatus, StatusLabel> = {
  OPEN: { text: 'Abierta', tone: 'warning' },
  ASSIGNED: { text: 'Asignada', tone: 'info' },
  IN_PROGRESS: { text: 'En curso', tone: 'info' },
  CLOSED: { text: 'Cerrada', tone: 'success' },
  CANCELLED: { text: 'Cancelada', tone: 'neutral' },
}

export const categories: Record<Category, string> = {
  PLUMBING: 'Plomería',
  ELECTRICAL: 'Electricidad',
  APPLIANCE: 'Electrodomésticos',
  STRUCTURE: 'Estructura',
  OTHER: 'Otro',
}

export const priorities: Record<Priority, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta' }

export const paymentMethods: Record<PaymentMethod, string> = {
  SIMULATED_TRANSFER: 'Transferencia simulada',
  SIMULATED_CARD: 'Tarjeta simulada',
  SIMULATED_CASH: 'Efectivo simulado',
}

export const concepts: Record<InvoiceItem['concept'], string> = {
  RENT: 'Canon',
  LATE_INTEREST: 'Interés de mora',
  OTHER: 'Otro',
}

export const documentKinds: Record<LeaseDocument['kind'], string> = {
  CONTRACT: 'Contrato',
  IDENTIFICATION: 'Identificación',
  OTHER: 'Otro',
}

export const attachmentKinds: Record<AttachmentKind, string> = { REPORT: 'Reporte', EVIDENCE: 'Evidencia' }

export const channels: Record<MaintenanceRequest['channel'], string> = {
  web: 'Portal',
  admin: 'Administración',
  bot: 'Telegram',
}
