import { skipSilence } from './silence'

const DOWNLOAD_TIME_LIMIT_MS = 30_000
const FADE_SECONDS = 0.004
const START_DELAY_SECONDS = 0.03
const DEVICE_WAKE_SECONDS = 0.4
const VOLUME_SMOOTHING_SECONDS = 0.01
const SPECTRUM = { fftSize: 1024, minDecibels: -60, maxDecibels: -14, smoothingTimeConstant: 0.5 }

type Playback = {
  source: AudioBufferSourceNode
  startsAt: number
  from: number
  to: number
}

export type Player = {
  wake: () => void
  load: (url: string) => Promise<AudioBuffer>
  play: (audio: AudioBuffer, from: number, to: number, onEnd: () => void) => void
  stop: () => void
  position: () => number | null
  setVolume: (volume: number) => void
  readSpectrum: () => Uint8Array
}

export function createPlayer(): Player {
  let context: AudioContext | undefined
  let output: GainNode | undefined
  let analyser: AnalyserNode | undefined
  let loudness = 1
  let playback: Playback | undefined

  function openContext(): AudioContext {
    if (!context) {
      context = new AudioContext()
      allowSoundInSilentMode()
    }

    return context
  }

  function openOutput(): GainNode {
    if (!output) {
      output = new GainNode(openContext(), { gain: loudness })
      output.connect(openContext().destination)
    }

    return output
  }

  function openAnalyser(): AnalyserNode {
    if (!analyser) {
      analyser = new AnalyserNode(openContext(), SPECTRUM)
      analyser.connect(openOutput())
    }

    return analyser
  }

  function wake() {
    void context?.resume()
  }

  async function load(url: string): Promise<AudioBuffer> {
    const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIME_LIMIT_MS) })

    if (!response.ok) {
      throw new Error(`The preview answered with status ${response.status}`)
    }

    return skipSilence(await openContext().decodeAudioData(await response.arrayBuffer()))
  }

  function play(audio: AudioBuffer, start: number, end: number, onEnd: () => void) {
    stop()
    wake()

    const to = Math.min(end, audio.duration)
    const from = Math.min(start, to)
    const { currentTime } = openContext()
    const source = new AudioBufferSourceNode(openContext(), { buffer: audio })
    const fade = new GainNode(openContext(), { gain: 0 })
    const startsAt = Math.max(currentTime + START_DELAY_SECONDS, DEVICE_WAKE_SECONDS)
    const endsAt = startsAt + to - from

    fade.gain.setValueAtTime(0, startsAt)
    fade.gain.linearRampToValueAtTime(1, startsAt + FADE_SECONDS)
    fade.gain.setValueAtTime(1, endsAt - FADE_SECONDS)
    fade.gain.linearRampToValueAtTime(0, endsAt)
    source.connect(fade).connect(openAnalyser())
    source.onended = () => {
      playback = undefined
      onEnd()
    }
    source.start(startsAt, from, to - from)
    playback = { source, startsAt, from, to }
  }

  function stop() {
    if (!playback) {
      return
    }

    playback.source.onended = null
    playback.source.stop()
    playback = undefined
  }

  function position(): number | null {
    if (!playback) {
      return null
    }

    const elapsed = Math.max(openContext().currentTime - playback.startsAt, 0)
    return Math.min(playback.from + elapsed, playback.to)
  }

  function setVolume(volume: number) {
    loudness = volume ** 2
    output?.gain.setTargetAtTime(loudness, openContext().currentTime, VOLUME_SMOOTHING_SECONDS)
  }

  function readSpectrum(): Uint8Array {
    const spectrum = new Uint8Array(openAnalyser().frequencyBinCount)
    openAnalyser().getByteFrequencyData(spectrum)
    return spectrum
  }

  return { wake, load, play, stop, position, setVolume, readSpectrum }
}

function allowSoundInSilentMode() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }

  if (audioSession) {
    audioSession.type = 'playback'
  }
}
