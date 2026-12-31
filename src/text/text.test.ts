import { expect, test } from 'vitest'
import { en } from './en'
import { lt } from './lt'

test('shortens stream counts in both languages', () => {
  expect(en.streams(5_742_392_419)).toBe('5.74 billion streams on Spotify')
  expect(lt.streams(5_742_392_419)).toBe('5,74 milijardo perklausų „Spotify“')
  expect(lt.streams(739_864_397)).toBe('740 milijonų perklausų „Spotify“')
})

test('shows hundredths of a second on the timer', () => {
  expect(en.preciseSeconds(0.1)).toBe('0.10s')
  expect(lt.preciseSeconds(0.13)).toBe('0,13 s')
})
