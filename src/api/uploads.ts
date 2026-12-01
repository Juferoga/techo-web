import { ApiError, fallbackError, toApiError } from './errors'
import { portalApi } from './portalApi'
import type { Attachment, AttachmentKind } from './types'

export const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp']

export interface UploadFailure {
  fileName: string
  message: string
}

export interface UploadSummary {
  uploaded: number
  failures: UploadFailure[]
}

function storageError(): ApiError {
  return new ApiError({
    status: 502,
    title: 'No se pudo subir el archivo',
    detail: 'El almacenamiento no recibió el archivo. Inténtalo de nuevo.',
    errors: [],
  })
}

async function putToStorage(uploadUrl: string, file: File): Promise<void> {
  let response: Response
  try {
    response = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
  } catch {
    throw storageError()
  }
  if (!response.ok) throw storageError()
}

export async function uploadPhoto(requestId: string, kind: AttachmentKind, file: File): Promise<Attachment> {
  if (!acceptedImageTypes.includes(file.type)) throw fallbackError(422)
  const ticket = await portalApi.createUpload({ requestId, kind, fileName: file.name, contentType: file.type })
  await putToStorage(ticket.uploadUrl, file)
  return portalApi.confirmUpload(ticket.attachmentId, requestId)
}

export async function uploadPhotos(
  requestId: string,
  kind: AttachmentKind,
  files: File[],
  onProgress: (current: number, total: number) => void = () => {},
): Promise<UploadSummary> {
  const summary: UploadSummary = { uploaded: 0, failures: [] }
  for (const [index, file] of files.entries()) {
    onProgress(index + 1, files.length)
    try {
      await uploadPhoto(requestId, kind, file)
      summary.uploaded += 1
    } catch (error) {
      summary.failures.push({ fileName: file.name, message: toApiError(error).detail })
    }
  }
  return summary
}

export function unsupportedFiles(files: File[]): File[] {
  return files.filter((file) => !acceptedImageTypes.includes(file.type))
}
