import { portalApi } from '../../api/portalApi'
import type { Lease, Page } from '../../api/types'
import { belongsTo, leaseGroups } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { useResource } from '../../shared/useResource'

export const maximumPageSize = 100

export interface UnitReference {
  leaseId: string
  unitId: string
}

export type UnitNamer = (reference: UnitReference) => string

export function leaseTitle(lease: Lease): string {
  return `${lease.buildingName}, unidad ${lease.unitCode}`
}

export function unitNamerFrom(leases: Lease[]): UnitNamer {
  return (reference) => {
    const lease =
      leases.find((candidate) => candidate.id === reference.leaseId) ??
      leases.find((candidate) => candidate.unitId === reference.unitId)
    return lease ? leaseTitle(lease) : `Unidad ${reference.unitId.slice(0, 8)}`
  }
}

const noLeases: Page<Lease> = { items: [], page: 0, size: maximumPageSize, total: 0 }

export function useUnitNames(): UnitNamer {
  const session = useSession()
  const canReadLeases = belongsTo(session, leaseGroups)
  const leases = useResource('unit-names', (signal) =>
    canReadLeases ? portalApi.leases(0, maximumPageSize, signal) : Promise.resolve(noLeases),
  )
  return unitNamerFrom(leases.data?.items ?? [])
}
