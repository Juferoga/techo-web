import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'

export async function renderPortal(path: string) {
  window.history.pushState({}, '', path)
  const user = userEvent.setup()
  const view = render(<App />)
  await screen.findByRole('navigation', { name: 'Principal' })
  return { user, ...view }
}

export function photo(name: string, type = 'image/jpeg'): File {
  return new File(['demo'], name, { type })
}
