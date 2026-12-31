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

test('forgets the previews that were not used for the longest time', async () => {
  const load = vi.fn(() => Promise.resolve(audio))
  const loadAudio = createPreviewCache(load)

  for (const url of ['first', 'second', '3', '4', '5', '6', '7', 'first', '8', 'first']) {
    await loadAudio(url)
  }
  expect(load).toHaveBeenCalledTimes(8)

  await loadAudio('second')
  expect(load).toHaveBeenCalledTimes(9)
})
