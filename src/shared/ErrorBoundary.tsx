import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="notice notice-danger" role="alert">
        <p className="notice-title">Algo salió mal en esta pantalla</p>
        <p>Recarga la página para continuar.</p>
        <button type="button" className="button button-secondary" onClick={() => window.location.reload()}>
          Recargar
        </button>
      </div>
    )
  }
}
