import { writeFile } from 'node:fs/promises'
import { drawPlayButton } from './playButton.ts'
import { drawTrailer } from './trailer.ts'

await writeFile('docs/trailer.svg', drawTrailer('moving'))
await writeFile('docs/trailer-still.svg', drawTrailer('still'))
await writeFile('docs/play.svg', drawPlayButton('moving'))
await writeFile('docs/play-still.svg', drawPlayButton('still'))
