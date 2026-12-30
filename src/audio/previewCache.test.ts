import { expect, test, vi } from 'vitest'
import { createPreviewCache } from './previewCache'

const audio = {} as AudioBuffer

test('loads each preview once', async () => {
  const load = vi.fn(() => Promise.resolve(audio))
  const loadAudio = createPreviewCache(load)

  await loadAudio('song')
  await loadAudio('song')

  expect(load).toHaveBeenCalledTimes(1)
})

test('loads a preview again after it failed', async () => {
  const load = vi.fn(() => Promise.resolve(audio)).mockRejectedValueOnce(new Error('Offline'))
  const loadAudio = createPreviewCache(load)

  await expect(loadAudio('song')).rejects.toThrow('Offline')
  await expect(loadAudio('song')).resolves.toBe(audio)
})
