import type { Text } from './en'

const wholeNumber = new Intl.NumberFormat('lt')
const decimal = new Intl.NumberFormat('lt', { maximumFractionDigits: 2 })
const hundredths = new Intl.NumberFormat('lt', { minimumFractionDigits: 2 })
const largeNumber = new Intl.NumberFormat('lt', {
  notation: 'compact',
  compactDisplay: 'long',
  maximumSignificantDigits: 3,
})
const plural = new Intl.PluralRules('lt')

const seconds = (value: number) => `${decimal.format(value)} s`

function points(value: number): string {
  const words: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'taškas', few: 'taškai' }

  return `${wholeNumber.format(value)} ${words[plural.select(value)] ?? 'taškų'}`
}

function pointsAsObject(value: number): string {
  const words: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'tašką', few: 'taškus' }

  return `${wholeNumber.format(value)} ${words[plural.select(value)] ?? 'taškų'}`
}

function pointsLost(lost: number): string {
  return lost === 0 ? 'Taškų neprarandi.' : `Prarandi ${pointsAsObject(lost)}.`
}

function songCount(value: number): string {
  const words: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'daina', few: 'dainos' }

  return `${wholeNumber.format(value)} ${words[plural.select(value)] ?? 'dainų'}`
}

function artistCount(value: number): string {
  const words: Partial<Record<Intl.LDMLPluralRule, string>> = {
    one: 'atlikėjas',
    few: 'atlikėjai',
  }

  return `${wholeNumber.format(value)} ${words[plural.select(value)] ?? 'atlikėjų'}`
}

export const lt: Text = {
  languageName: 'Lietuvių',
  number: (value) => wholeNumber.format(value),
  seconds,
  preciseSeconds: (value) => `${hundredths.format(value)} s`,
  points,
  streams: (value) => `${largeNumber.format(value)} perklausų „Spotify“`,
  difficulties: {
    easy: 'lengva',
    normal: 'normalu',
    hard: 'sunku',
    insane: 'beprotiška',
    impossible: 'neįmanoma',
  },
  modes: { global: 'Pasaulio', lithuanian: 'Lietuviškos' },
  themes: { light: 'Šviesi', dark: 'Tamsi' },
  intro: 'Išgirsk dainos akimirką ir atspėk, kokia tai daina.',
  songChoice: 'Dainos',
  gameLength: 'Žaidimo trukmė',
  gameLengths: { five: '5 dainos', endless: 'Begalinis' },
  difficultyChoice: 'Sunkumas',
  artists: 'Atlikėjai',
  artistRule: 'Groti dainas, kurias atlieka',
  artistRules: { all: 'Visi', only: 'Tik', except: 'Išskyrus' },
  artistSummary: (rule, count) =>
    rule === 'only' ? `Tik ${artistCount(count)}` : `Visi, išskyrus ${wholeNumber.format(count)}`,
  allArtists: 'Visi atlikėjai',
  chosenArtists: 'Atrinkti atlikėjai',
  findArtist: 'Ieškok atlikėjo',
  noArtists: 'Tokių atlikėjų nėra',
  noChosenArtists: 'Atlikėjų dar nepasirinkai, todėl gros visų dainos.',
  artistsFailed: 'Nepavyko įkelti atlikėjų.',
  removeArtist: (name) => `Pašalinti: ${name}`,
  songCount,
  songNumber: (value) => `Daina Nr. ${wholeNumber.format(value)}`,
  highScore: (value) => `Rekordas ${wholeNumber.format(value)}`,
  suddenDeath: 'Staigi mirtis',
  suddenDeathRule: 'Pasidavus bent kartą, žaidimas baigiasi.',
  loadingSongs: 'Ieškome dainų…',
  songsFailed: 'Nepavyko įkelti dainų. Patikrink interneto ryšį ir bandyk dar kartą.',
  moreSongsFailed: 'Nepavyko įkelti daugiau dainų. Patikrink interneto ryšį ir bandyk dar kartą.',
  noMatchingSongs: 'Tokių dainų nėra. Pasirink daugiau atlikėjų arba sunkumo lygių.',
  settings: 'Nustatymai',
  theme: 'Išvaizda',
  language: 'Kalba',
  increment: 'Atrakinimo mygtukas prideda',
  uniqueArtists: 'Atlikėjai nesikartoja',
  switchStates: { on: 'Taip', off: 'Ne' },
  close: 'Uždaryti',
  quit: 'Išeiti',
  quitQuestion: 'Baigti šį žaidimą?',
  quitWarning: 'Šio žaidimo rezultatas nebus išsaugotas.',
  endGame: 'Baigti',
  endGameQuestion: 'Baigti šį žaidimą?',
  endGameWarning: 'Dabartinė daina nebus įskaičiuota.',
  keepPlaying: 'Žaisti toliau',
  play: 'Groti',
  playUntil: (value) => `Groti iki ${seconds(value)}`,
  playFrom: (value) => `Groti nuo ${seconds(value)}`,
  stop: 'Stabdyti',
  skip: 'Praleisti',
  giveUp: 'Pasiduoti',
  giveUpQuestion: 'Pasiduoti ir baigti žaidimą?',
  timeline: 'Vieta dainoje',
  volume: 'Garsumas',
  loadingAudio: 'Įkeliame dainą…',
  audioFailed: 'Nepavyko įkelti šios dainos.',
  tryAgain: 'Bandyti dar kartą',
  firstPlayHint: (value) => `Spausk „Groti“ ir išgirsk pirmas ${seconds(value)}.`,
  guessHint: 'Atpažinai? Įrašyk spėjimą. Jei ne, atrakink daugiau už taškus.',
  cost: (value) => `−${wholeNumber.format(value)}`,
  unlockMore: (value, cost) =>
    `+${seconds(value)}, ${cost === 0 ? 'nemokamai' : `kainuoja ${pointsAsObject(cost)}`}`,
  worthNow: (value) => `${points(value)}, jei atspėsi dabar`,
  worthAfterPlaying: (value) => `${points(value)}, jei tiek pasiklausysi`,
  search: 'Spėk pagal dainą arba atlikėją',
  noResults: 'Tokių dainų nėra',
  wrongGuess: (title, lost) => `Ne „${title}“. ${pointsLost(lost)}`,
  rightArtist: (lost) => `Atlikėjas tas pats, bet daina kita. ${pointsLost(lost)}`,
  repeatedGuess: (title) => `„${title}“ jau spėta. Taškų neprarandi.`,
  howItWasGuessed: (heard, wrongGuesses) =>
    `Išklausyta ${hundredths.format(heard)} s${wrongGuesses === 0 ? '' : `, klaidingų spėjimų: ${wholeNumber.format(wrongGuesses)}`}`,
  skipped: 'Praleista',
  lost: 'Žaidimas baigtas',
  listen: 'Klausyk „Apple Music“',
  nextSong: 'Kita daina',
  seeScore: 'Rodyti rezultatą',
  newGame: 'Naujas žaidimas',
  menu: 'Meniu',
  finalScore: 'Galutinis rezultatas',
  guessedCount: (guessed, total) =>
    `Atspėta dainų: ${wholeNumber.format(guessed)} iš ${wholeNumber.format(total)}`,
  unrankedGame: 'Rekordai skaičiuojami tik žaidžiant su visais atlikėjais.',
  unrankedEndless: 'Rekordai skaičiuojami tik žaidžiant 5 dainas.',
  newHighScore: 'Naujas rekordas',
  newHighScoreBy: (value) => `Naujas rekordas, ${wholeNumber.format(value)} daugiau nei anksčiau`,
  highScoreToBeat: (value) => `Tavo rekordas – ${wholeNumber.format(value)}`,
}
