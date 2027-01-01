const AUDIBLE_LEVEL = 0.01
const MAX_SKIPPED_SECONDS = 3

export function skipSilence(audio: AudioBuffer): AudioBuffer {
  const { length, numberOfChannels, sampleRate } = audio
  const channels = Array.from({ length: numberOfChannels }, (_, index) =>
    audio.getChannelData(index),
  )
  const start = findStart(channels, sampleRate)

  if (start === 0) {
    return audio
  }

  const audible = new AudioBuffer({ length: length - start, numberOfChannels, sampleRate })
  channels.forEach((samples, index) => audible.copyToChannel(samples.subarray(start), index))
  return audible
}

export function findStart(channels: Float32Array[], sampleRate: number): number {
  const firstSounds = channels
    .map((samples) => samples.findIndex((sample) => Math.abs(sample) >= AUDIBLE_LEVEL))
    .filter((index) => index >= 0)

  return firstSounds.length === 0
    ? 0
    : Math.min(...firstSounds, Math.round(MAX_SKIPPED_SECONDS * sampleRate))
}
