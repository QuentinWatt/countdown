/** Classic Countdown letter-bag frequencies. */
const VOWEL_COUNTS: Record<string, number> = {
  A: 15,
  E: 21,
  I: 13,
  O: 13,
  U: 5,
}

const CONSONANT_COUNTS: Record<string, number> = {
  B: 2,
  C: 3,
  D: 6,
  F: 2,
  G: 3,
  H: 2,
  J: 1,
  K: 1,
  L: 5,
  M: 4,
  N: 8,
  P: 4,
  Q: 1,
  R: 9,
  S: 9,
  T: 9,
  V: 1,
  W: 1,
  X: 1,
  Y: 1,
  Z: 1,
}

export const LETTER_SLOTS = 9
export const ROUND_SECONDS = 30
export const MIN_VOWELS = 3
export const MAX_VOWELS = 5
export const MIN_CONSONANTS = 4
export const MAX_CONSONANTS = 6
export const VOWEL_LETTERS = new Set(['A', 'E', 'I', 'O', 'U'])
export const LETTER_SPLIT_RULE =
  'Vowel & consonant minimums: You must pick at least 3 vowels (A, E, I, O, U) and at least 4 consonants, giving three valid splits: 3V/6C, 4V/5C, or 5V/4C.'

export function isVowelLetter(letter: string): boolean {
  return VOWEL_LETTERS.has(letter.toUpperCase())
}

export function countLetterSplit(letters: string[]) {
  let vowels = 0
  let consonants = 0
  for (const letter of letters) {
    if (isVowelLetter(letter)) {
      vowels += 1
    } else {
      consonants += 1
    }
  }
  return { vowels, consonants }
}

function splitStillPossible(vowels: number, consonants: number): boolean {
  const remaining = LETTER_SLOTS - vowels - consonants
  if (remaining < 0) {
    return false
  }
  return (
    vowels <= MAX_VOWELS
    && consonants <= MAX_CONSONANTS
    && vowels + remaining >= MIN_VOWELS
    && consonants + remaining >= MIN_CONSONANTS
  )
}

export function canPickKind(letters: string[], kind: 'vowel' | 'consonant'): boolean {
  if (letters.length >= LETTER_SLOTS) {
    return false
  }
  const { vowels, consonants } = countLetterSplit(letters)
  if (kind === 'vowel') {
    return splitStillPossible(vowels + 1, consonants)
  }
  return splitStillPossible(vowels, consonants + 1)
}

export function isValidLetterSplit(letters: string[]): boolean {
  if (letters.length !== LETTER_SLOTS) {
    return false
  }
  const { vowels, consonants } = countLetterSplit(letters)
  return (
    (vowels === 3 && consonants === 6)
    || (vowels === 4 && consonants === 5)
    || (vowels === 5 && consonants === 4)
  )
}

/** Countdown letters: 9-letter word scores double. */
export function lettersPoints(wordLength: number): number {
  if (wordLength < 1) {
    return 0
  }
  return wordLength === LETTER_SLOTS ? LETTER_SLOTS * 2 : wordLength
}

function expand(counts: Record<string, number>): string[] {
  const tiles: string[] = []
  for (const [letter, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i += 1) {
      tiles.push(letter)
    }
  }
  return tiles
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = next[i]!
    next[i] = next[j]!
    next[j] = swap
  }
  return next
}

export function createLetterBags() {
  return {
    vowels: shuffle(expand(VOWEL_COUNTS)),
    consonants: shuffle(expand(CONSONANT_COUNTS)),
  }
}

export function drawLetter(bag: string[]): string | undefined {
  return bag.pop()
}

export function normalizePlayedWord(raw: string): string {
  return raw.replace(/[^A-Za-z]/g, '').toUpperCase()
}

export function isPlayedWordValid(word: string, tiles: string[]): boolean {
  const normalized = normalizePlayedWord(word)
  if (!normalized) {
    return true
  }
  return normalized.length <= LETTER_SLOTS && canFormWord(normalized, tiles)
}

export function canFormWord(word: string, tiles: string[]): boolean {
  const bag = [...tiles.map((tile) => tile.toUpperCase())]
  for (const letter of word.toUpperCase()) {
    const index = bag.indexOf(letter)
    if (index === -1) {
      return false
    }
    bag.splice(index, 1)
  }
  return word.length >= 2
}

export function sanitizeSolverWords(raw: unknown, tiles: string[]): string[] {
  const values = Array.isArray(raw) ? raw : []
  const unique = new Set<string>()
  for (const item of values) {
    if (typeof item !== 'string') {
      continue
    }
    const word = item.replace(/[^A-Za-z]/g, '').toUpperCase()
    if (!canFormWord(word, tiles)) {
      continue
    }
    unique.add(word)
  }
  return [...unique]
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .slice(0, 3)
}
