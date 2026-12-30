const FADE_SECONDS = 0.004
const START_DELAY_SECONDS = 0.03

type Playback = {
  source: AudioBufferSourceNode
  startsAt: number
  from: number
  to: number
}

export type Player = {
  load: (url: string) => Promise<AudioBuffer>
  play: (audio: AudioBuffer, from: number, to: number, onEnd: () => void) => void
  stop: () => void
  position: () => number | null
}

export function createPlayer(): Player {
  let context: AudioContext | undefined
  let playback: Playback | undefined

  function openContext(): AudioContext {
    if (!context) {
      context = new AudioContext()
      allowSoundInSilentMode()
    }

    return context
  }

  async function load(url: string): Promise<AudioBuffer> {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`The preview answered with status ${response.status}`)
    }

    return openContext().decodeAudioData(await response.arrayBuffer())
  }

  function play(audio: AudioBuffer, from: number, to: number, onEnd: () => void) {
    stop()

    const { currentTime, destination } = openContext()
    const source = new AudioBufferSourceNode(openContext(), { buffer: audio })
    const volume = new GainNode(openContext(), { gain: 0 })
    const startsAt = currentTime + START_DELAY_SECONDS
    const endsAt = startsAt + to - from

    volume.gain.setValueAtTime(0, startsAt)
    volume.gain.linearRampToValueAtTime(1, startsAt + FADE_SECONDS)
    volume.gain.setValueAtTime(1, endsAt - FADE_SECONDS)
    volume.gain.linearRampToValueAtTime(0, endsAt)
    source.connect(volume).connect(destination)
    source.onended = () => {
      playback = undefined
      onEnd()
    }
    source.start(startsAt, from, to - from)
    void openContext().resume()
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

  return { load, play, stop, position }
}

function allowSoundInSilentMode() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }

  if (audioSession) {
    audioSession.type = 'playback'
  }
}
