export function safeWebUrl(candidate: string | null | undefined): string | undefined {
  if (!candidate) return undefined
  try {
    const url = new URL(candidate, window.location.origin)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    return undefined
  }
}
