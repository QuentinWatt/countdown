import { LETTER_SLOTS, sanitizeSolverWords } from '~/utils/letters'

const SOLVE_TIMEOUT_MS = 120_000

interface GeminiResponse {
  candidates?: Array<{
    finishReason?: string
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
}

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
  const byLength = parsed.byLength
  if (byLength && typeof byLength === 'object') {
    for (const group of Object.values(byLength as Record<string, unknown>)) {
      if (Array.isArray(group)) {
        collected.push(...group)
      }
    }
  }
  return collected
}

function wordsFromRawText(text: string): string[] {
  return text.toUpperCase().match(/\b[A-Z]{2,9}\b/g) ?? []
}

function geminiFailureReason(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'unknown'
  }
  const fetchError = error as {
    name?: string
    status?: number
    statusCode?: number
    message?: string
    data?: { error?: { message?: string; status?: string; code?: number } }
  }
  if (fetchError.name === 'TimeoutError' || /timeout/i.test(fetchError.message ?? '')) {
    return 'timeout'
  }
  const status = fetchError.statusCode ?? fetchError.status ?? fetchError.data?.error?.code
  const message = fetchError.data?.error?.message ?? fetchError.data?.error?.status ?? fetchError.message
  return [status, message].filter(Boolean).join(' ').slice(0, 240)
}

export default defineEventHandler(async (event) => {
  event.node.req.setTimeout(SOLVE_TIMEOUT_MS + 5_000)
  event.node.res.setTimeout(SOLVE_TIMEOUT_MS + 5_000)

  const body = await readBody<{ letters?: unknown }>(event)
  const letters = parseLetters(body?.letters)
  if (letters.length !== LETTER_SLOTS) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Exactly nine letters are required.',
    })
  }

  const config = useRuntimeConfig(event)
  const apiKey = config.geminiApiKey
  if (!apiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Gemini API key is not configured.',
    })
  }

  const tiles = letters.join(' ')
  const request = {
    method: 'POST' as const,
    timeout: SOLVE_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: {
      contents: [
        {
          parts: [
            {
              text: `Countdown letters round. The chosen tiles are: ${tiles}.

Using only these tiles (each letter at most as many times as it appears), list valid English dictionary words in this order:
1. Every possible 9-letter word
2. Then every possible 8-letter word
3. Then 7-letter words
4. Then 6-letter words
5. Then 5-letter words if you still have fewer than 3 words overall

Do not invent letters. Skip a length if none exist. Return JSON only:
{"nine":["..."],"eight":["..."],"seven":["..."],"six":["..."],"five":["..."]}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 2048,
        response_mime_type: 'application/json',
        response_schema: {
          type: 'OBJECT',
          properties: {
            nine: { type: 'ARRAY', items: { type: 'STRING' } },
            eight: { type: 'ARRAY', items: { type: 'STRING' } },
            seven: { type: 'ARRAY', items: { type: 'STRING' } },
            six: { type: 'ARRAY', items: { type: 'STRING' } },
            five: { type: 'ARRAY', items: { type: 'STRING' } },
          },
        },
      },
    },
  }

  let gemini: GeminiResponse | undefined
  let lastReason = 'unknown'
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      gemini = await $fetch<GeminiResponse>(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
        request,
      )
      break
    } catch (error) {
      lastReason = geminiFailureReason(error)
      const retryable = /503|429|timeout|UNAVAILABLE|high demand/i.test(lastReason)
      console.error(`Gemini letters solve failed (attempt ${attempt}):`, lastReason)
      if (!retryable || attempt === 3) {
        throw createError({
          statusCode: 502,
          statusMessage: 'Gemini could not solve this letters round.',
          data: { reason: lastReason },
        })
      }
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt))
    }
  }
  if (!gemini) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Gemini could not solve this letters round.',
      data: { reason: lastReason },
    })
  }

  const candidate = gemini.candidates?.[0]
  const text = candidate?.content?.parts?.[0]?.text ?? ''
  if (!text) {
    console.error('Gemini letters solve empty response:', candidate?.finishReason ?? 'no-candidate')
  }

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
  if (!words.length) {
    console.error(
      'Gemini letters solve had no usable words:',
      candidate?.finishReason ?? 'unknown-finish',
      text.slice(0, 200),
    )
  }
  return { words }
})
