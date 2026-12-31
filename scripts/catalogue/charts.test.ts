import { expect, test } from 'vitest'
import { isMusic, parseAllTimeChart, parseArtistPage, parseWeeklyChart } from './charts.ts'

test('reads songs and stream counts from the all-time chart', () => {
  const html = `
    <tr><th class="text">Artist and Title</th><th>Streams</th></tr>
    <tr><td class="text"><div>Elton John - Cold Heart - PNAU Remix</div></td><td>2,345,678</td><td>9</td></tr>`

  expect(parseAllTimeChart(html)).toEqual([
    { artist: 'Elton John', title: 'Cold Heart - PNAU Remix', streams: 2_345_678 },
  ])
})

test('reads songs and artist pages from the weekly chart', () => {
  const html = `
    <tr>
    <td class="text mp"><div><a href="../artist/a1B2.html">G&amp;G Sindikatas</a> - <a href="../track/c3.html">Tiems</a></div></td>
    <td>369</td><td class="np mini text">(x13)</td>
    <td>5,656</td></tr>`

  expect(parseWeeklyChart(html)).toEqual([
    { artist: 'G&G Sindikatas', title: 'Tiems', chartStreams: 5_656, artistPageId: 'a1B2' },
  ])
})

test('reads stream counts from an artist page', () => {
  const html = `
    <tr><td class="text"><div><a href="https://open.spotify.com/track/3i">Blinding Lights</a></div></td><td>5,742</td></tr>`

  expect(parseArtistPage(html)).toEqual([{ title: 'Blinding Lights', streams: 5_742 }])
})

test.each([
  ['Clean Baby Sleep White Noise (Loopable)', false],
  ['White Noise - 145 hz', false],
  ['White Noise', true],
])('decides whether %s is music', (title, expected) => {
  expect(isMusic({ artist: 'Anyone', title })).toBe(expected)
})
