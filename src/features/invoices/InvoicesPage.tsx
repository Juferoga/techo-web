import { useSearchParams } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { InvoiceStatus } from '../../api/types'
import { invoiceStatuses } from '../../shared/labels'
import { PagedList, usePageNumber } from '../../shared/PagedList'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { useResource } from '../../shared/useResource'
import { useUnitNames } from '../leases/unitNames'
import { InvoiceCard } from './InvoiceCard'

const statusParameter = 'estado'

function statusFrom(value: string | null): InvoiceStatus | undefined {
  return value && Object.hasOwn(invoiceStatuses, value) ? (value as InvoiceStatus) : undefined
}

export function InvoicesPage() {
  const [search, setSearch] = useSearchParams()
  const page = usePageNumber()
  const status = statusFrom(search.get(statusParameter))
  const unitName = useUnitNames()
  const resource = useResource(`invoices:${status ?? 'all'}:${page}`, (signal) =>
    portalApi.invoices(page, status, signal),
  )

  return (
    <>
      <PageHeading title="Cuentas de cobro" />
      <div className="field field-inline">
        <label htmlFor="invoice-status">Estado</label>
        <select
          id="invoice-status"
          value={status ?? ''}
          onChange={(event) => setSearch(event.target.value ? { [statusParameter]: event.target.value } : {})}
        >
          <option value="">Todos</option>
          {Object.entries(invoiceStatuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label.text}
            </option>
          ))}
        </select>
      </div>
      <ResourceView resource={resource}>
        {(invoices) => (
          <>
            <h2 className="visually-hidden">Lista de cuentas</h2>
            <PagedList
              page={invoices}
              label="Cuentas"
              empty={status ? 'No hay cuentas en ese estado.' : 'Todavía no tienes cuentas de cobro.'}
            >
              {(invoice) => <InvoiceCard invoice={invoice} unitName={unitName(invoice)} />}
            </PagedList>
          </>
        )}
      </ResourceView>
    </>
  )
}
