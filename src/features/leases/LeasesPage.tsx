import { pageSize, portalApi } from '../../api/portalApi'
import { PagedList, usePageNumber } from '../../shared/PagedList'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { useResource } from '../../shared/useResource'
import { LeaseCard } from './LeaseCard'

export function LeasesPage() {
  const page = usePageNumber()
  const resource = useResource(`leases:${page}`, (signal) => portalApi.leases(page, pageSize, signal))
  return (
    <>
      <PageHeading title="Mis contratos" />
      <ResourceView resource={resource}>
        {(leases) => (
          <>
            <h2 className="visually-hidden">Lista de contratos</h2>
            <PagedList page={leases} label="Contratos" empty="Todavía no tienes contratos.">
              {(lease) => <LeaseCard lease={lease} />}
            </PagedList>
          </>
        )}
      </ResourceView>
    </>
  )
}
