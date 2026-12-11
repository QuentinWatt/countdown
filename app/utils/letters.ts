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
