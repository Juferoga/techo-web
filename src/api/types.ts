export type Group = 'inquilinos' | 'propietarios' | 'tecnicos'

export interface Session {
  userId: string
  name: string
  email: string
  groups: string[]
}

export interface Page<T> {
  items: T[]
  page: number
  size: number
  total: number
}

export type LeaseStatus = 'DRAFT' | 'ACTIVE' | 'TERMINATED' | 'EXPIRED'

export interface Lease {
  id: string
  unitId: string
  unitCode: string
  buildingName: string
  tenantUserId: string
  ownerUserId: string
  rentAmount: number
  paymentDay: number
  startDate: string
  endDate: string
  status: LeaseStatus
  version: number
}

export interface Guarantor {
  fullName: string
  documentNumber: string
  phone: string
  email: string
}

export interface LeaseDocument {
  id: string
  kind: 'CONTRACT' | 'IDENTIFICATION' | 'OTHER'
  fileName: string
  createdAt: string
}

export interface RentChange {
  ipcYear: number
  effectiveDate: string
  previousAmount: number
  newAmount: number
}

export interface LeaseDetail extends Lease {
  guarantors: Guarantor[]
  documents: LeaseDocument[]
  rentChanges: RentChange[]
}

export type InvoiceStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE'

export interface Invoice {
  id: string
  leaseId: string
  unitId: string
  tenantUserId: string
  ownerUserId: string
  period: string
  issueDate: string
  dueDate: string
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  status: InvoiceStatus
}

export type PaymentMethod = 'SIMULATED_TRANSFER' | 'SIMULATED_CARD' | 'SIMULATED_CASH'

export interface Payment {
  id: string
  invoiceId: string
  amount: number
  method: PaymentMethod
  reference?: string | null
  paidAt: string
}

export interface InvoiceItem {
  concept: 'RENT' | 'LATE_INTEREST' | 'OTHER'
  description: string
  amount: number
}

export interface InvoiceDetail extends Invoice {
  items: InvoiceItem[]
  payments: Payment[]
}

export type ReceiptStatus = 'REQUESTED' | 'READY' | 'FAILED'

export interface Receipt {
  id: string
  paymentId: string
  number: string
  status: ReceiptStatus
  downloadUrl?: string | null
}

export interface NewPayment {
  invoiceId: string
  amount: number
  method: PaymentMethod
}

export interface PaymentResult {
  payment: Payment
  invoice: { status: InvoiceStatus; pendingAmount: number }
  receipt: { id: string; number: string; status: ReceiptStatus }
}

export interface Balance {
  tenantUserId: string
  pendingAmount: number
  overdueAmount: number
  openInvoices: number
  nextDueDate?: string | null
}

export type RequestStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'CLOSED' | 'CANCELLED'
export type Category = 'PLUMBING' | 'ELECTRICAL' | 'APPLIANCE' | 'STRUCTURE' | 'OTHER'
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH'
export type AttachmentKind = 'REPORT' | 'EVIDENCE'

export interface MaintenanceRequest {
  id: string
  unitId: string
  leaseId: string
  tenantUserId: string
  ownerUserId: string
  technicianUserId?: string | null
  category: Category
  priority: Priority
  description: string
  status: RequestStatus
  channel: 'web' | 'admin' | 'bot'
  createdAt: string
  closedAt?: string | null
}

export interface Attachment {
  id: string
  kind: AttachmentKind
  contentType: string
  url: string
}

export interface StatusChange {
  fromStatus?: RequestStatus | null
  toStatus: RequestStatus
  changedBy: string
  note?: string | null
  changedAt: string
}

export interface RequestDetail extends MaintenanceRequest {
  closingNotes?: string | null
  attachments: Attachment[]
  history: StatusChange[]
}

export interface NewMaintenanceRequest {
  leaseId: string
  category: Category
  priority: Priority
  description: string
}

export interface NewUpload {
  requestId: string
  kind: AttachmentKind
  fileName: string
  contentType: string
}

export interface UploadTicket {
  attachmentId: string
  uploadUrl: string
  expiresAt: string
}

export interface Home {
  balance?: Balance | null
  leases: Lease[]
  openRequests: MaintenanceRequest[]
  pendingInvoices: Invoice[]
}

export interface TelegramLink {
  code: string
  expiresAt: string
}
