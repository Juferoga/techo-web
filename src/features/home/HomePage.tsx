import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { Balance, Home, Session } from '../../api/types'
import { belongsTo, leaseGroups } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { Details } from '../../shared/Details'
import { EmptyState } from '../../shared/Feedback'
import { formatDate, formatMoney } from '../../shared/format'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { useResource } from '../../shared/useResource'
import { InvoiceCard } from '../invoices/InvoiceCard'
import { LeaseCard } from '../leases/LeaseCard'
import { unitNamerFrom } from '../leases/unitNames'
import { RequestCard } from '../maintenance/RequestCard'

function BalanceSummary({ balance }: { balance: Balance }) {
  return (
    <section className="card balance" aria-labelledby="home-balance">
      <h2 id="home-balance">Tu saldo</h2>
      <Details
        entries={[
          ['Saldo pendiente', formatMoney(balance.pendingAmount)],
          ['En mora', formatMoney(balance.overdueAmount)],
          ['Cuentas abiertas', balance.openInvoices],
          ['Próximo vencimiento', balance.nextDueDate ? formatDate(balance.nextDueDate) : 'Ninguno'],
        ]}
      />
    </section>
  )
}

interface HomeSectionProps<T extends { id: string }> {
  id: string
  title: string
  items: T[]
  empty: string
  more: { to: string; label: string }
  children: (item: T) => ReactNode
}

function HomeSection<T extends { id: string }>({ id, title, items, empty, more, children }: HomeSectionProps<T>) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {items.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <ul className="card-list">
          {items.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
      <p>
        <Link to={more.to}>{more.label}</Link>
      </p>
    </section>
  )
}

function HomeContent({ home, session }: { home: Home; session: Session }) {
  const seesLeases = belongsTo(session, leaseGroups)
  const onlyTechnician = !seesLeases
  const unitName = unitNamerFrom(home.leases)
  return (
    <>
      {home.balance && <BalanceSummary balance={home.balance} />}
      {seesLeases && (
        <HomeSection
          id="home-invoices"
          title="Cuentas pendientes"
          items={home.pendingInvoices}
          empty="No hay cuentas pendientes."
          more={{ to: '/cuentas', label: 'Ver todas las cuentas' }}
        >
          {(invoice) => <InvoiceCard invoice={invoice} unitName={unitName(invoice)} />}
        </HomeSection>
      )}
      <HomeSection
        id="home-requests"
        title={onlyTechnician ? 'Tus solicitudes asignadas' : 'Solicitudes abiertas'}
        items={home.openRequests}
        empty={onlyTechnician ? 'No tienes solicitudes asignadas.' : 'No hay solicitudes abiertas.'}
        more={{ to: '/mantenimiento', label: 'Ir a mantenimiento' }}
      >
        {(request) => <RequestCard request={request} unitName={unitName(request)} />}
      </HomeSection>
      {seesLeases && (
        <HomeSection
          id="home-leases"
          title="Contratos"
          items={home.leases}
          empty="No hay contratos para mostrar."
          more={{ to: '/contratos', label: 'Ver mis contratos' }}
        >
          {(lease) => <LeaseCard lease={lease} />}
        </HomeSection>
      )}
    </>
  )
}

export function HomePage() {
  const session = useSession()
  const resource = useResource('home', portalApi.home)
  return (
    <>
      <PageHeading title="Resumen">
        <p>Hola, {session.name}.</p>
      </PageHeading>
      <ResourceView resource={resource}>{(home) => <HomeContent home={home} session={session} />}</ResourceView>
    </>
  )
}
