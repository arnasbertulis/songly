import { useEffect, useState } from 'react'
import type { LoadAudio } from './previewCache'

export type PreviewAudio =
  { status: 'loading' } | { status: 'failed' } | { status: 'ready'; audio: AudioBuffer }

export function usePreviewAudio(
  loadAudio: LoadAudio,
  url: string,
): { preview: PreviewAudio; retry: () => void } {
  const [preview, setPreview] = useState<PreviewAudio>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true
    const show = (result: PreviewAudio) => isCurrent && setPreview(result)

    loadAudio(url).then(
      (audio) => show({ status: 'ready', audio }),
      () => show({ status: 'failed' }),
    )

    return () => {
      isCurrent = false
    }
  }, [loadAudio, url, attempt])

  function retry() {
    setPreview({ status: 'loading' })
    setAttempt(attempt + 1)
  }

  return { preview, retry }
}
