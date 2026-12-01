import { useEffect, useRef, useState } from 'react'
import { toApiError, type ApiError } from '../../api/errors'
import { portalApi } from '../../api/portalApi'
import type { TelegramLink } from '../../api/types'
import { ErrorNotice } from '../../shared/ErrorNotice'
import { formatCountdown, formatDateTime } from '../../shared/format'
import { PageHeading } from '../../shared/PageHeading'

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [active])
  return now
}

function LinkCode({ link }: { link: TelegramLink }) {
  const now = useNow(true)
  const [copied, setCopied] = useState<string>()
  const remaining = Date.parse(link.expiresAt) - now
  const command = `/vincular ${link.code}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setCopied('Comando copiado.')
    } catch {
      setCopied('No se pudo copiar. Escríbelo a mano.')
    }
  }

  if (remaining <= 0) {
    return <p role="alert">El código venció. Genera uno nuevo.</p>
  }

  return (
    <>
      <p>Envía este mensaje al bot de Techo antes de que venza:</p>
      <p className="link-command">
        <code>{command}</code>
      </p>
      <p>El código sirve una sola vez y vence el {formatDateTime(link.expiresAt)}</p>
      <p>
        Tiempo restante: <span className="countdown">{formatCountdown(remaining)}</span>
      </p>
      <button type="button" className="button button-secondary" onClick={copy}>
        Copiar comando
      </button>
      <p role="status">{copied}</p>
    </>
  )
}

export function TelegramPage() {
  const [link, setLink] = useState<TelegramLink>()
  const [error, setError] = useState<ApiError>()
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)

  async function generate() {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setError(undefined)
    try {
      setLink(await portalApi.createTelegramLink())
    } catch (failure) {
      setLink(undefined)
      setError(toApiError(failure))
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return (
    <>
      <PageHeading title="Vincular Telegram">
        <p>Vincula tu chat para consultar tu saldo, crear solicitudes y recibir avisos.</p>
      </PageHeading>
      <section className="card" aria-labelledby="telegram-steps">
        <h2 id="telegram-steps">Cómo vincularlo</h2>
        <ol>
          <li>Genera un código en esta pantalla.</li>
          <li>Abre el chat del bot de Techo en Telegram.</li>
          <li>Envía el comando que aparece junto con el código.</li>
        </ol>
        {error && <ErrorNotice error={error} />}
        <p className="visually-hidden" role="status">
          {link ? `Código generado: ${link.code.split('').join(' ')}` : ''}
        </p>
        {link && <LinkCode key={link.code} link={link} />}
        <button type="button" className="button" onClick={generate} aria-disabled={sending}>
          {sending ? 'Generando código' : link ? 'Generar otro código' : 'Generar código'}
        </button>
      </section>
    </>
  )
}
