export const NUMBER_SLOTS = 6
export const MAX_LARGE = 4
export const MIN_LARGE = 0
export const MIN_TARGET = 101
export const MAX_TARGET = 999
export const LARGE_VALUES = [25, 50, 75, 100] as const
export const NUMBER_SPLIT_RULE =
  'Choose 6 numbers. At most 4 large (25, 50, 75, 100). All six may be small (1–10).'

export type NumberKind = 'small' | 'large'

const LARGE_SET = new Set<number>(LARGE_VALUES)

export function isLargeNumber(value: number): boolean {
  return LARGE_SET.has(value)
}

export function countLarge(numbers: number[]): number {
  return numbers.filter(isLargeNumber).length
}

export function canPickNumberKind(
  numbers: number[],
  kind: NumberKind,
  bags: { smalls: number[]; larges: number[] },
): boolean {
  if (numbers.length >= NUMBER_SLOTS) {
    return false
  }
  if (kind === 'large') {
    return countLarge(numbers) < MAX_LARGE && bags.larges.length > 0
  }
  return bags.smalls.length > 0
}

export function isValidNumberSelection(numbers: number[]): boolean {
  if (numbers.length !== NUMBER_SLOTS) {
    return false
  }
  const larges = countLarge(numbers)
  return larges >= MIN_LARGE && larges <= MAX_LARGE
}

export function generateTarget(): number {
  return MIN_TARGET + Math.floor(Math.random() * (MAX_TARGET - MIN_TARGET + 1))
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

export function createNumberBags() {
  const smalls: number[] = []
  for (let n = 1; n <= 10; n += 1) {
    smalls.push(n, n)
  }
  return {
    smalls: shuffle(smalls),
    larges: shuffle([...LARGE_VALUES]),
  }
}

export function drawNumber(bag: number[]): number | undefined {
  return bag.pop()
}
