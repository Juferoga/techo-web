import type { Ref } from 'react'
import { acceptedImageTypes, unsupportedFiles } from '../../api/uploads'

export function photoProblem(files: File[]): string | undefined {
  const rejected = unsupportedFiles(files)
  if (rejected.length === 0) return undefined
  return `Solo se aceptan fotos JPEG, PNG o WebP. Revisa: ${rejected.map((file) => file.name).join(', ')}.`
}

interface PhotoFieldProps {
  id: string
  label: string
  problem?: string
  inputRef?: Ref<HTMLInputElement>
  onChange: (files: File[]) => void
}

export function PhotoField({ id, label, problem, inputRef, onChange }: PhotoFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        type="file"
        multiple
        accept={acceptedImageTypes.join(',')}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-hint ${id}-problem` : `${id}-hint`}
        onChange={(event) => onChange(Array.from(event.target.files ?? []))}
      />
      <p className="field-hint" id={`${id}-hint`}>
        Formatos JPEG, PNG o WebP. Puedes elegir varias.
      </p>
      {problem && (
        <p className="field-problem" id={`${id}-problem`} role="alert">
          {problem}
        </p>
      )}
    </div>
  )
}
