import { writeFile } from 'node:fs/promises'
import { drawPlayButton } from './playButton.ts'
import { drawTrailer } from './trailer.ts'

await writeFile('docs/trailer.svg', drawTrailer())
await writeFile('docs/play.svg', drawPlayButton())
