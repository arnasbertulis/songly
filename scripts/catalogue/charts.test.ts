import { expect, test } from 'vitest'
import { parseChart } from './charts.ts'

test('reads artists and titles from chart rows', () => {
  const html = `
    <tr><th class="text">Artist and Title</th></tr>
    <tr><td class="text"><div>Elton John - Cold Heart - PNAU Remix</div></td><td>1</td></tr>
    <tr><td class="text mp"><div><a href="#">G&amp;G Sindikatas</a> - <a href="#">Tiems</a></div></td></tr>`

  expect(parseChart(html)).toEqual([
    { artist: 'Elton John', title: 'Cold Heart - PNAU Remix' },
    { artist: 'G&G Sindikatas', title: 'Tiems' },
  ])
})
