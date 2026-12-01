import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import type { Page } from '../api/types'
import { EmptyState } from './Feedback'

export const pageParameter = 'pagina'

export function usePageNumber(): number {
  const [search] = useSearchParams()
  const requested = Number(search.get(pageParameter) ?? '1')
  return Number.isInteger(requested) && requested > 0 ? requested - 1 : 0
}

interface PagedListProps<T extends { id: string }> {
  page: Page<T>
  label: string
  empty: string
  children: (item: T) => ReactNode
}

export function PagedList<T extends { id: string }>({ page, label, empty, children }: PagedListProps<T>) {
  const [search, setSearch] = useSearchParams()
  const pages = Math.max(1, Math.ceil(page.total / Math.max(1, page.size)))

  function goTo(index: number) {
    const next = new URLSearchParams(search)
    next.set(pageParameter, String(index + 1))
    setSearch(next)
  }

  return (
    <>
      {page.items.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <ul className="card-list" aria-label={label}>
          {page.items.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
      {(pages > 1 || page.page > 0) && (
        <nav className="pagination" aria-label={`Páginas de ${label.toLowerCase()}`}>
          <button type="button" className="button button-secondary" disabled={page.page <= 0} onClick={() => goTo(page.page - 1)}>
            Anterior
          </button>
          <span>
            Página {page.page + 1} de {pages}
          </span>
          <button type="button" className="button button-secondary" disabled={page.page + 1 >= pages} onClick={() => goTo(page.page + 1)}>
            Siguiente
          </button>
        </nav>
      )}
    </>
  )
}
