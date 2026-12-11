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

export function normalizePlayedTotal(raw: string): string {
  return raw.replace(/\D/g, '')
}

export function parsePlayedTotal(raw: string): number | null {
  const digits = normalizePlayedTotal(raw)
  if (!digits) {
    return null
  }
  const value = Number(digits)
  if (!Number.isInteger(value) || value < 0) {
    return null
  }
  return value
}

export function isPlayedTotalValid(raw: string): boolean {
  const digits = normalizePlayedTotal(raw)
  if (!digits) {
    return true
  }
  return Number.isInteger(Number(digits))
}

export function numbersDistance(total: number, target: number): number {
  return Math.abs(total - target)
}

/** Exact 10, within 5 → 7, within 10 → 5, otherwise 0. */
export function numbersPoints(distance: number): number {
  if (distance <= 0) {
    return 10
  }
  if (distance <= 5) {
    return 7
  }
  if (distance <= 10) {
    return 5
  }
  return 0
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

export interface NumbersSolution {
  result: number
  exact: boolean
  working: string
}

interface Term {
  value: number
  steps: string[]
}

function combineTerms(left: Term, right: Term): Term[] {
  const lo = left.value <= right.value ? left : right
  const hi = left.value <= right.value ? right : left
  const next: Term[] = []
  const push = (value: number, line: string) => {
    if (!Number.isInteger(value) || value < 1) {
      return
    }
    next.push({ value, steps: [...left.steps, ...right.steps, line] })
  }
  push(left.value + right.value, `${left.value} + ${right.value} = ${left.value + right.value}`)
  if (hi.value !== lo.value) {
    push(hi.value - lo.value, `${hi.value} - ${lo.value} = ${hi.value - lo.value}`)
  }
  if (left.value !== 1 && right.value !== 1) {
    push(left.value * right.value, `${left.value} × ${right.value} = ${left.value * right.value}`)
  }
  if (lo.value > 1 && hi.value % lo.value === 0) {
    push(hi.value / lo.value, `${hi.value} ÷ ${lo.value} = ${hi.value / lo.value}`)
  }
  return next
}

export function solveNumbers(tiles: number[], target: number): NumbersSolution {
  const values = tiles.filter((n) => Number.isInteger(n) && n > 0)
  if (!values.length || !Number.isInteger(target)) {
    return { result: 0, exact: false, working: 'No solution.' }
  }

  let best: Term = { value: values[0]!, steps: [] }
  let bestDiff = Math.abs(best.value - target)
  let visits = 0

  function consider(term: Term) {
    const diff = Math.abs(term.value - target)
    if (diff < bestDiff) {
      bestDiff = diff
      best = term
    }
  }

  function search(terms: Term[]) {
    if (bestDiff === 0 || visits > 80_000) {
      return
    }
    visits += 1
    for (const term of terms) {
      consider(term)
    }
    if (terms.length < 2) {
      return
    }
    for (let i = 0; i < terms.length; i += 1) {
      for (let j = i + 1; j < terms.length; j += 1) {
        const left = terms[i]!
        const right = terms[j]!
        const rest = terms.filter((_, index) => index !== i && index !== j)
        for (const made of combineTerms(left, right)) {
          search([...rest, made])
          if (bestDiff === 0) {
            return
          }
        }
      }
    }
  }

  search(values.map((value) => ({ value, steps: [] })))
  const exact = bestDiff === 0
  const header = exact ? `Exact: ${best.value}` : `Closest: ${best.value} (off by ${bestDiff})`
  return {
    result: best.value,
    exact,
    working: [header, ...best.steps].join('\n'),
  }
}

export function sanitizeSolverWorking(raw: unknown): string {
  if (typeof raw !== 'string') {
    return ''
  }
  return raw
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[a-zA-Z]*/g, '').replace(/```/g, ''))
    .replace(/\r/g, '')
    .trim()
    .slice(0, 4000)
}
