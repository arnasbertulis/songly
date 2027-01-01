import type { Difficulty } from '../game/song'
import type { ArtistRule } from '../songs/artistFilter'
import type { Mode } from '../songs/catalogues'
import type { GameLength } from '../storage/gameOptions'
import type { Theme } from '../storage/settings'

const wholeNumber = new Intl.NumberFormat('en')
const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
const hundredths = new Intl.NumberFormat('en', { minimumFractionDigits: 2 })
const largeNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  compactDisplay: 'long',
  maximumSignificantDigits: 3,
})

const seconds = (value: number) => `${decimal.format(value)}s`
const points = (value: number) => `${wholeNumber.format(value)} ${value === 1 ? 'point' : 'points'}`
const pointsLost = (lost: number) =>
  lost === 0 ? 'No points lost.' : `That costs ${points(lost)}.`

const difficulties: Record<Difficulty, string> = {
  easy: 'easy',
  normal: 'normal',
  hard: 'hard',
  insane: 'insane',
  impossible: 'impossible',
}
const modes: Record<Mode, string> = { global: 'Global', lithuanian: 'Lithuanian' }
const themes: Record<Theme, string> = { light: 'Light', dark: 'Dark' }
const gameLengths: Record<GameLength, string> = { five: '5 songs', endless: 'Endless' }
const artistRules: Record<ArtistRule, string> = { all: 'All', only: 'Only', except: 'Except' }

export const en = {
  languageName: 'English',
  number: (value: number) => wholeNumber.format(value),
  seconds,
  preciseSeconds: (value: number) => `${hundredths.format(value)}s`,
  points,
  streams: (value: number) => `${largeNumber.format(value)} streams on Spotify`,
  difficulties,
  modes,
  themes,
  intro: 'Hear a split second of a song and guess what it is.',
  songChoice: 'Songs',
  gameLength: 'Game length',
  gameLengths,
  difficultyChoice: 'Difficulties',
  artists: 'Artists',
  artistRule: 'Play songs by',
  artistRules,
  artistSummary: (rule: ArtistRule, count: number) =>
    `${rule === 'only' ? 'Only' : 'All except'} ${wholeNumber.format(count)} ${count === 1 ? 'artist' : 'artists'}`,
  allArtists: 'All artists',
  chosenArtists: 'Chosen artists',
  findArtist: 'Find an artist',
  noArtists: 'No artists match that',
  noChosenArtists: 'No artists chosen yet, so songs by everyone will play.',
  artistsFailed: 'The artists could not be loaded.',
  removeArtist: (name: string) => `Remove ${name}`,
  songCount: (count: number) => `${wholeNumber.format(count)} ${count === 1 ? 'song' : 'songs'}`,
  songNumber: (value: number) => `Song ${wholeNumber.format(value)}`,
  highScore: (value: number) => `Best ${wholeNumber.format(value)}`,
  suddenDeath: 'Sudden death',
  suddenDeathRule: 'Give up on one song and the game is over.',
  loadingSongs: 'Finding songs…',
  songsFailed: 'The songs could not be loaded. Check your connection and start again.',
  moreSongsFailed: 'More songs could not be loaded. Check your connection and try again.',
  noMatchingSongs: 'No songs match your choices. Choose more artists or difficulties.',
  settings: 'Settings',
  theme: 'Theme',
  language: 'Language',
  increment: 'Unlock button adds',
  uniqueArtists: 'One song per artist',
  switchStates: { on: 'On', off: 'Off' },
  close: 'Close',
  quit: 'Quit',
  quitQuestion: 'Quit this game?',
  quitWarning: 'Your score from this game will not be saved.',
  endGame: 'End game',
  endGameQuestion: 'End this game?',
  endGameWarning: 'The song you are on will not count.',
  keepPlaying: 'Keep playing',
  play: 'Play',
  playUntil: (value: number) => `Play to ${seconds(value)}`,
  playFrom: (value: number) => `Play from ${seconds(value)}`,
  stop: 'Stop',
  skip: 'Skip song',
  giveUp: 'Give up',
  giveUpQuestion: 'Give up this game?',
  timeline: 'Song position',
  volume: 'Volume',
  loadingAudio: 'Loading the song…',
  audioFailed: 'This song could not be loaded.',
  tryAgain: 'Try again',
  firstPlayHint: (value: number) => `Press Play to hear the first ${seconds(value)}.`,
  guessHint: 'Know it? Type your guess. To hear more, unlock time for points.',
  cost: (value: number) => `−${wholeNumber.format(value)}`,
  unlockMore: (value: number, cost: number) =>
    `+${seconds(value)}, ${cost === 0 ? 'free' : `costs ${points(cost)}`}`,
  worthNow: (value: number) => `${points(value)} if you guess now`,
  worthAfterPlaying: (value: number) => `${points(value)} if you play this`,
  search: 'Guess by title or artist',
  noResults: 'No songs match that',
  wrongGuess: (title: string, lost: number) => `Not ${endSentence(title)} ${pointsLost(lost)}`,
  rightArtist: (lost: number) => `Right artist, wrong song. ${pointsLost(lost)}`,
  repeatedGuess: (title: string) => `You already tried ${endSentence(title)} No points lost.`,
  howItWasGuessed: (heard: number, wrongGuesses: number) =>
    `Heard ${hundredths.format(heard)}s${wrongGuesses === 0 ? '' : `, ${wholeNumber.format(wrongGuesses)} wrong ${wrongGuesses === 1 ? 'guess' : 'guesses'}`}`,
  skipped: 'Skipped',
  lost: 'Game over',
  listen: 'Listen on Apple Music',
  nextSong: 'Next song',
  seeScore: 'See your score',
  newGame: 'New game',
  menu: 'Menu',
  finalScore: 'Final score',
  guessedCount: (guessed: number, total: number) =>
    `${wholeNumber.format(guessed)} of ${wholeNumber.format(total)} songs guessed`,
  unrankedGame: 'High scores only count when you play with all artists.',
  unrankedEndless: 'High scores only count in 5-song games.',
  newHighScore: 'New high score',
  newHighScoreBy: (value: number) =>
    `New high score, ${wholeNumber.format(value)} more than before`,
  highScoreToBeat: (value: number) => `Your best is ${wholeNumber.format(value)}`,
}

export type Text = typeof en

function endSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`
}
