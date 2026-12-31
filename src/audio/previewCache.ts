const MAX_PREVIEWS = 7

export type LoadAudio = (url: string) => Promise<AudioBuffer>

export function createPreviewCache(load: LoadAudio): LoadAudio {
  const previews = new Map<string, Promise<AudioBuffer>>()

  function dropOldest() {
    const [oldestUrl] = previews.keys()

    if (oldestUrl !== undefined && previews.size > MAX_PREVIEWS) {
      previews.delete(oldestUrl)
    }
  }

  return (url) => {
    const preview = previews.get(url) ?? load(url)

    previews.delete(url)
    previews.set(url, preview)
    dropOldest()
    preview.catch(() => previews.delete(url))
    return preview
  }
}
