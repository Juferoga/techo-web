import type {
  Group,
  Invoice,
  InvoiceDetail,
  LeaseDetail,
  RequestDetail,
  Session,
} from '../../src/api/types'

export const filesOrigin = 'https://files.example.test'

export function sessionFor(...groups: (Group | 'admins')[]): Session {
  const userId = groups.includes('tecnicos') ? 'tecnico.demo' : groups.includes('propietarios') ? 'propietario.demo' : 'inquilino.demo'
  return { userId, name: 'Persona de Prueba', email: `${userId}@techo.test`, groups }
}

export function lease(overrides: Partial<LeaseDetail> = {}): LeaseDetail {
  return {
    id: 'lease-1',
    unitId: 'unit-1',
    unitCode: '201',
    buildingName: 'Edificio Ficticio',
    tenantUserId: 'inquilino.demo',
    ownerUserId: 'propietario.demo',
    rentAmount: 850000,
    paymentDay: 5,
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    status: 'ACTIVE',
    version: 1,
    guarantors: [{ fullName: 'Codeudor Inventado', documentNumber: '0000000001', phone: '3000000000', email: 'codeudor@techo.test' }],
    documents: [{ id: 'doc-1', kind: 'CONTRACT', fileName: 'contrato-demo.pdf', createdAt: '2026-01-20T15:00:00Z' }],
    rentChanges: [{ ipcYear: 2025, effectiveDate: '2026-02-01', previousAmount: 800000, newAmount: 850000 }],
    ...overrides,
  }
}

export function invoice(overrides: Partial<InvoiceDetail> = {}): InvoiceDetail {
  return {
    id: 'invoice-1',
    leaseId: 'lease-1',
    unitId: 'unit-1',
    tenantUserId: 'inquilino.demo',
    ownerUserId: 'propietario.demo',
    period: '2026-12',
    issueDate: '2026-12-01',
    dueDate: '2026-12-05',
    totalAmount: 850000,
    paidAmount: 0,
    pendingAmount: 850000,
    status: 'PENDING',
    items: [{ concept: 'RENT', description: 'Canon de diciembre', amount: 850000 }],
    payments: [],
    ...overrides,
  }
}

export function summaryOf(detail: InvoiceDetail): Invoice {
  const { items: _items, payments: _payments, ...summary } = detail
  return summary
}

export function maintenanceRequest(overrides: Partial<RequestDetail> = {}): RequestDetail {
  return {
    id: 'request-1',
    unitId: 'unit-1',
    leaseId: 'lease-1',
    tenantUserId: 'inquilino.demo',
    ownerUserId: 'propietario.demo',
    technicianUserId: null,
    category: 'PLUMBING',
    priority: 'MEDIUM',
    description: 'El lavamanos gotea',
    status: 'OPEN',
    channel: 'web',
    createdAt: '2026-12-01T14:00:00Z',
    attachments: [],
    history: [{ toStatus: 'OPEN', changedBy: 'inquilino.demo', changedAt: '2026-12-01T14:00:00Z' }],
    ...overrides,
  }
}
