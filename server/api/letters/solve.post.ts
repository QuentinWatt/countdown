import { LETTER_SLOTS, sanitizeSolverWords } from '~/utils/letters'

interface GeminiResponse {
  candidates?: Array<{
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

export default defineEventHandler(async (event) => {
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
  let gemini: GeminiResponse
  try {
    gemini = await $fetch<GeminiResponse>(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: {
          contents: [
            {
              parts: [
                {
                  text: `You are a Countdown letters-round solver. The nine tiles are: ${tiles}.
Return the three longest valid English words that can be made from these tiles.
Rules:
- Use each tile at most as many times as it appears.
- Do not use letters that are not in the tiles.
- Words must be real English dictionary words of at least 2 letters.
- Prefer longer words. If lengths tie, prefer common words.
Return JSON only: {"words":["WORDONE","WORDTWO","WORDTHREE"]}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            response_mime_type: 'application/json',
            response_schema: {
              type: 'OBJECT',
              properties: {
                words: {
                  type: 'ARRAY',
                  items: { type: 'STRING' },
                },
              },
              required: ['words'],
            },
          },
        },
      },
    )
  } catch {
    throw createError({
      statusCode: 502,
      statusMessage: 'Gemini could not solve this letters round.',
    })
  }

  const text = gemini.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  let parsed: { words?: unknown } = {}
  try {
    parsed = JSON.parse(text) as { words?: unknown }
  } catch {
    parsed = {}
  }

  return { words: sanitizeSolverWords(parsed.words, letters) }
})
