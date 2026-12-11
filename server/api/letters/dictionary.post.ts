import { LETTER_SLOTS, normalizePlayedWord } from '~/utils/letters'
import { isDictionaryWord } from '~~/server/utils/wordlist'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ word?: unknown }>(event)
  const word = typeof body?.word === 'string' ? normalizePlayedWord(body.word) : ''
  if (word.length < 2 || word.length > LETTER_SLOTS) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Word must be 2–9 letters.',
    })
  }

  return { word, inDictionary: isDictionaryWord(word) }
})
