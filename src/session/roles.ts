import type { Group, Session } from '../api/types'

export const portalGroups: Group[] = ['inquilinos', 'propietarios', 'tecnicos']
export const leaseGroups: Group[] = ['inquilinos', 'propietarios']

export function belongsTo(session: Session, groups: Group[]): boolean {
  return groups.some((group) => session.groups.includes(group))
}

export function isTenantOf(session: Session, resource: { tenantUserId: string }): boolean {
  return belongsTo(session, ['inquilinos']) && resource.tenantUserId === session.userId
}

export function isAssignedTechnician(session: Session, resource: { technicianUserId?: string | null }): boolean {
  return belongsTo(session, ['tecnicos']) && resource.technicianUserId === session.userId
}
