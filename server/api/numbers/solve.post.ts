import {
  MIN_TARGET,
  MAX_TARGET,
  NUMBER_SLOTS,
  sanitizeSolverWorking,
  solveNumbers,
} from '~/utils/numbers'
import { generateGeminiJson, geminiCandidateText } from '~~/server/utils/gemini'

function parseNumbers(input: unknown): number[] {
  if (!Array.isArray(input)) {
    return []
  }
  return input
    .map((item) => (typeof item === 'number' ? item : Number(item)))
    .filter((item) => Number.isInteger(item) && item > 0)
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{ numbers?: unknown; target?: unknown }>(event)
  const numbers = parseNumbers(body?.numbers)
  const target = typeof body?.target === 'number' ? body.target : Number(body?.target)
  if (numbers.length !== NUMBER_SLOTS) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Exactly six numbers are required.',
    })
  }
  if (!Number.isInteger(target) || target < MIN_TARGET || target > MAX_TARGET) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Target must be an integer from 101 to 999.',
    })
  }

  const local = solveNumbers(numbers, target)
  const config = useRuntimeConfig(event)
  const apiKey = config.geminiApiKey
  if (!apiKey) {
    return { ...local, source: 'solver' }
  }

  try {
    const gemini = await generateGeminiJson({
      apiKey,
      logLabel: 'Gemini numbers solve',
      timeoutMs: 20_000,
      maxOutputTokens: 800,
      temperature: 0.2,
      prompt: `Countdown numbers round.
Tiles: ${numbers.join(', ')}
Target: ${target}

Use each tile at most once. Only + − × ÷. Every intermediate must be a positive integer.
Prefer an exact solution. If exact is impossible, give the closest result.
Return JSON only:
{"result":123,"exact":true,"working":"100 + 25 = 125\\n125 × 3 = 375"}
working must be plain lines of arithmetic, one step per line, no markdown.`,
      schema: {
        type: 'OBJECT',
        properties: {
          result: { type: 'NUMBER' },
          exact: { type: 'BOOLEAN' },
          working: { type: 'STRING' },
        },
        required: ['result', 'exact', 'working'],
      },
    })

    const text = geminiCandidateText(gemini)
    let parsed: { result?: unknown; exact?: unknown; working?: unknown } = {}
    try {
      parsed = JSON.parse(text) as { result?: unknown; exact?: unknown; working?: unknown }
    } catch {
      parsed = {}
    }
    const result = typeof parsed.result === 'number' && Number.isFinite(parsed.result)
      ? Math.round(parsed.result)
      : local.result
    const working = sanitizeSolverWorking(parsed.working) || local.working
    const exact = parsed.exact === true || result === target
    return {
      result,
      exact,
      working: working.includes('\n') || working.includes('=')
        ? working
        : local.working,
      source: 'gemini',
    }
  } catch (error) {
    const reason = error && typeof error === 'object' && 'data' in error
      ? (error as { data?: { reason?: string } }).data?.reason
      : 'unknown'
    console.error('Gemini numbers solve falling back to solver:', reason)
    return { ...local, source: 'solver' }
  }
})
