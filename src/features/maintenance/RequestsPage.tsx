import { Link } from 'react-router'
import { portalApi } from '../../api/portalApi'
import { belongsTo } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { PagedList, usePageNumber } from '../../shared/PagedList'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { useResource } from '../../shared/useResource'
import { useUnitNames } from '../leases/unitNames'
import { RequestCard } from './RequestCard'

export function RequestsPage() {
  const session = useSession()
  const page = usePageNumber()
  const unitName = useUnitNames()
  const resource = useResource(`requests:${page}`, (signal) => portalApi.maintenanceRequests(page, signal))

  return (
    <>
      <PageHeading title="Mantenimiento">
        {belongsTo(session, ['inquilinos']) && (
          <Link className="button" to="/mantenimiento/nueva">
            Nueva solicitud
          </Link>
        )}
      </PageHeading>
      <ResourceView resource={resource}>
        {(requests) => (
          <>
            <h2 className="visually-hidden">Lista de solicitudes</h2>
            <PagedList page={requests} label="Solicitudes" empty="No hay solicitudes de mantenimiento.">
              {(request) => <RequestCard request={request} unitName={unitName(request)} />}
            </PagedList>
          </>
        )}
      </ResourceView>
    </>
  )
}
