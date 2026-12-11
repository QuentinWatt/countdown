import { LETTER_SLOTS, sanitizeSolverWords } from '~/utils/letters'
import { generateGeminiJson, geminiCandidateText } from '~~/server/utils/gemini'
import { longestWordsFromTiles } from '~~/server/utils/wordlist'

function parseLetters(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return []
  }
  return input
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.replace(/[^A-Za-z]/g, '').toUpperCase())
    .filter((item) => item.length === 1)
}

function collectCandidateWords(parsed: Record<string, unknown>): unknown[] {
  const collected: unknown[] = []
  if (Array.isArray(parsed.words)) {
    collected.push(...parsed.words)
  }
  for (const key of ['nine', 'eight', 'seven', 'six', 'five', 'four', 'three', 'two', '9', '8', '7', '6', '5', '4', '3', '2']) {
    const group = parsed[key]
    if (Array.isArray(group)) {
      collected.push(...group)
    }
  }
  return collected
}

function wordsFromRawText(text: string): string[] {
  return text.toUpperCase().match(/\b[A-Z]{2,9}\b/g) ?? []
}

async function geminiWords(apiKey: string, letters: string[]): Promise<string[]> {
  const tiles = letters.join(' ')
  const gemini = await generateGeminiJson({
    apiKey,
    logLabel: 'Gemini letters solve',
    timeoutMs: 12_000,
    maxOutputTokens: 256,
    prompt: `Countdown letters round. Tiles: ${tiles}.
Return the three longest valid English words using only these tiles (each letter at most as often as it appears). JSON only: {"words":["WORDONE","WORDTWO","WORDTHREE"]}`,
    schema: {
      type: 'OBJECT',
      properties: {
        words: { type: 'ARRAY', items: { type: 'STRING' } },
      },
      required: ['words'],
    },
  })

  const text = geminiCandidateText(gemini)
  let parsed: Record<string, unknown> = {}
  try {
    parsed = JSON.parse(text) as Record<string, unknown>
  } catch {
    parsed = {}
  }
  let words = sanitizeSolverWords(collectCandidateWords(parsed), letters)
  if (!words.length) {
    words = sanitizeSolverWords(wordsFromRawText(text), letters)
  }
  return words
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{ letters?: unknown }>(event)
  const letters = parseLetters(body?.letters)
  if (letters.length !== LETTER_SLOTS) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Exactly nine letters are required.',
    })
  }

  const localWords = longestWordsFromTiles(letters, 3)
  const config = useRuntimeConfig(event)
  const apiKey = config.geminiApiKey
  if (!apiKey) {
    return { words: localWords, source: 'dictionary' }
  }

  try {
    const remote = await geminiWords(apiKey, letters)
    const words = sanitizeSolverWords([...remote, ...localWords], letters)
    return { words, source: remote.length ? 'gemini' : 'dictionary' }
  } catch (error) {
    const reason = error && typeof error === 'object' && 'data' in error
      ? (error as { data?: { reason?: string } }).data?.reason
      : 'unknown'
    console.error('Gemini letters solve falling back to dictionary:', reason)
    return { words: localWords, source: 'dictionary' }
  }
})
