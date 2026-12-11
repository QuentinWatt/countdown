import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canFormWord, normalizePlayedWord } from '~/utils/letters'

let cached: Set<string> | null = null

export function englishWords(): Set<string> {
  if (cached) {
    return cached
  }
  let text = ''
  try {
    text = readFileSync(join(process.cwd(), 'server/data/words-2-9.txt'), 'utf8')
  } catch {
    text = ''
  }
  cached = new Set(
    text
      .split(/\r?\n/)
      .map((line) => line.trim().toUpperCase())
      .filter((word) => word.length >= 2 && word.length <= 9),
  )
  return cached
}

export function isDictionaryWord(word: string): boolean {
  const normalized = normalizePlayedWord(word)
  return normalized.length >= 2 && englishWords().has(normalized)
}

export function longestWordsFromTiles(tiles: string[], limit = 3): string[] {
  const matches: string[] = []
  for (const word of englishWords()) {
    if (canFormWord(word, tiles)) {
      matches.push(word)
    }
  }
  return matches.sort((a, b) => b.length - a.length || a.localeCompare(b)).slice(0, limit)
}
