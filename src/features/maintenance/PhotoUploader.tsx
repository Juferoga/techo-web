import { useRef, useState, type FormEvent } from 'react'
import type { AttachmentKind } from '../../api/types'
import { uploadPhotos, type UploadSummary } from '../../api/uploads'
import { PhotoField, photoProblem } from './PhotoField'
import { UploadReport } from './UploadReport'

interface PhotoUploaderProps {
  requestId: string
  kind: AttachmentKind
  label: string
  onUploaded: () => void
}

export function PhotoUploader({ requestId, kind, label, onUploaded }: PhotoUploaderProps) {
  const [files, setFiles] = useState<File[]>([])
  const [problem, setProblem] = useState<string>()
  const [progress, setProgress] = useState<string>()
  const [summary, setSummary] = useState<UploadSummary>()
  const input = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    const found = files.length === 0 ? 'Elige al menos una foto.' : photoProblem(files)
    setProblem(found)
    if (found) {
      input.current?.focus()
      return
    }
    inFlight.current = true
    setSummary(undefined)
    const result = await uploadPhotos(requestId, kind, files, (current, total) =>
      setProgress(`Subiendo foto ${current} de ${total}`),
    )
    inFlight.current = false
    setProgress(undefined)
    setSummary(result)
    setFiles([])
    if (input.current) input.current.value = ''
    if (result.uploaded > 0) onUploaded()
  }

  return (
    <form onSubmit={submit} noValidate>
      <PhotoField
        id={`photos-${kind.toLowerCase()}`}
        label={label}
        problem={problem}
        inputRef={input}
        onChange={(selected) => {
          setFiles(selected)
          setProblem(photoProblem(selected))
        }}
      />
      <p role="status">{progress}</p>
      {summary && <UploadReport summary={summary} />}
      <button type="submit" className="button button-secondary" aria-disabled={progress !== undefined}>
        Subir fotos
      </button>
    </form>
  )
}
