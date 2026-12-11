export interface GeminiResponse {
  candidates?: Array<{
    finishReason?: string
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
}

const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest']

export function geminiFailureReason(error: unknown): string {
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

export function geminiCandidateText(gemini: GeminiResponse | undefined): string {
  return gemini?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
}

export async function generateGeminiJson(options: {
  apiKey: string
  prompt: string
  schema: Record<string, unknown>
  timeoutMs?: number
  temperature?: number
  maxOutputTokens?: number
  logLabel: string
}): Promise<GeminiResponse> {
  const timeoutMs = options.timeoutMs ?? 12_000
  let lastReason = 'unknown'

  for (const model of MODELS) {
    try {
      return await $fetch<GeminiResponse>(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          timeout: timeoutMs,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': options.apiKey,
          },
          body: {
            contents: [{ parts: [{ text: options.prompt }] }],
            generationConfig: {
              temperature: options.temperature ?? 0.1,
              maxOutputTokens: options.maxOutputTokens ?? 512,
              response_mime_type: 'application/json',
              response_schema: options.schema,
            },
          },
        },
      )
    } catch (error) {
      lastReason = geminiFailureReason(error)
      console.error(`${options.logLabel} (${model}) failed:`, lastReason)
    }
  }

  throw createError({
    statusCode: 502,
    statusMessage: 'Gemini request failed.',
    data: { reason: lastReason },
  })
}
