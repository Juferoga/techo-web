import type { ReactNode, Ref } from 'react'
import universityMark from '../../brand/marca-digital/svg/udistrital-color.svg'

export const academicNotice = 'Proyecto académico, no es un canal oficial de la Universidad Distrital'

interface ShellProps {
  user?: ReactNode
  navigation?: ReactNode
  mainRef?: Ref<HTMLElement>
  children: ReactNode
}

export function Shell({ user, navigation, mainRef, children }: ShellProps) {
  return (
    <div className="shell">
      <a className="skip-link" href="#content">
        Saltar al contenido
      </a>
      <header className="masthead">
        <div className="brand-space">
          <img className="brand-mark" src={universityMark} alt="U. Distrital" width="128" />
        </div>
        <div className="product">
          <p className="product-name">Techo</p>
          <p className="product-tagline">Portal de arriendos</p>
        </div>
        {user}
      </header>
      {navigation}
      <main id="content" className="content" tabIndex={-1} ref={mainRef}>
        {children}
      </main>
      <footer className="footer">
        <p>{academicNotice}</p>
      </footer>
    </div>
  )
}
