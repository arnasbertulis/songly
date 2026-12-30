export type LoadAudio = (url: string) => Promise<AudioBuffer>

export function createPreviewCache(load: LoadAudio): LoadAudio {
  const previews = new Map<string, Promise<AudioBuffer>>()

  return (url) => {
    const cached = previews.get(url)

    if (cached) {
      return cached
    }

    const preview = load(url)
    previews.set(url, preview)
    preview.catch(() => previews.delete(url))
    return preview
  }
}
