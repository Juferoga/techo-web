import { useEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { portalApi } from './api/portalApi'
import type { Group, Session } from './api/types'
import { HomePage } from './features/home/HomePage'
import { InvoiceDetailPage } from './features/invoices/InvoiceDetailPage'
import { InvoicesPage } from './features/invoices/InvoicesPage'
import { LeaseDetailPage } from './features/leases/LeaseDetailPage'
import { LeasesPage } from './features/leases/LeasesPage'
import { NewRequestPage } from './features/maintenance/NewRequestPage'
import { RequestDetailPage } from './features/maintenance/RequestDetailPage'
import { RequestsPage } from './features/maintenance/RequestsPage'
import { ReceiptPage } from './features/receipts/ReceiptPage'
import { TelegramPage } from './features/telegram/TelegramPage'
import { belongsTo, leaseGroups, portalGroups } from './session/roles'
import { SessionContext, useSession } from './session/SessionContext'
import { ErrorBoundary } from './shared/ErrorBoundary'
import { PageHeading } from './shared/PageHeading'
import { ResourceView } from './shared/ResourceView'
import { Shell } from './shared/Shell'
import { useResource } from './shared/useResource'

interface Section {
  path: string
  label: string
  groups: Group[]
}

const sections: Section[] = [
  { path: '/', label: 'Resumen', groups: portalGroups },
  { path: '/contratos', label: 'Mis contratos', groups: leaseGroups },
  { path: '/cuentas', label: 'Cuentas', groups: leaseGroups },
  { path: '/mantenimiento', label: 'Mantenimiento', groups: portalGroups },
  { path: '/telegram', label: 'Vincular Telegram', groups: portalGroups },
]

function Restricted({ groups, children }: { groups: Group[]; children: ReactNode }) {
  const session = useSession()
  if (belongsTo(session, groups)) return children
  return (
    <>
      <PageHeading title="Sección no disponible" />
      <p>Tu perfil no tiene acceso a esta sección.</p>
      <Link to="/">Volver al resumen</Link>
    </>
  )
}

function NotFoundPage() {
  return (
    <>
      <PageHeading title="Página no encontrada" />
      <p>La dirección que abriste no existe en el portal.</p>
      <Link to="/">Volver al resumen</Link>
    </>
  )
}

function Navigation({ session }: { session: Session }) {
  return (
    <nav className="navigation" aria-label="Principal">
      <ul>
        {sections
          .filter((section) => belongsTo(session, section.groups))
          .map((section) => (
            <li key={section.path}>
              <NavLink to={section.path} end={section.path === '/'}>
                {section.label}
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  )
}

function Portal({ session }: { session: Session }) {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    main.current?.focus()
    main.current?.scrollIntoView?.()
  }, [pathname])

  const restricted = (groups: Group[], page: ReactNode) => <Restricted groups={groups}>{page}</Restricted>

  return (
    <SessionContext value={session}>
      <Shell
        mainRef={main}
        navigation={<Navigation session={session} />}
        user={<p className="user-name">{session.name}</p>}
      >
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/contratos" element={restricted(leaseGroups, <LeasesPage />)} />
            <Route path="/contratos/:leaseId" element={restricted(leaseGroups, <LeaseDetailPage />)} />
            <Route path="/cuentas" element={restricted(leaseGroups, <InvoicesPage />)} />
            <Route path="/cuentas/:invoiceId" element={restricted(leaseGroups, <InvoiceDetailPage />)} />
            <Route path="/pagos/:paymentId/recibo" element={restricted(leaseGroups, <ReceiptPage />)} />
            <Route path="/mantenimiento" element={<RequestsPage />} />
            <Route path="/mantenimiento/nueva" element={restricted(['inquilinos'], <NewRequestPage />)} />
            <Route path="/mantenimiento/:requestId" element={<RequestDetailPage />} />
            <Route path="/telegram" element={<TelegramPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </Shell>
    </SessionContext>
  )
}

function SessionGate() {
  const resource = useResource('session', portalApi.session)
  const session = resource.data

  if (session && belongsTo(session, portalGroups)) return <Portal session={session} />

  return (
    <Shell>
      {session ? (
        <>
          <PageHeading title="Sin acceso al portal" />
          <p>
            Hola, {session.name}. El portal es para inquilinos, propietarios y técnicos, y tu cuenta no pertenece a
            ninguno de esos grupos.
          </p>
        </>
      ) : (
        <>
          <PageHeading title="Portal de Techo" />
          <ResourceView resource={resource}>{() => null}</ResourceView>
        </>
      )}
    </Shell>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <SessionGate />
    </BrowserRouter>
  )
}
