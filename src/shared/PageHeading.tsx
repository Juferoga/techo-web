import { useEffect, type ReactNode } from 'react'

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | Techo`
  }, [title])
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      {children}
    </div>
  )
}
