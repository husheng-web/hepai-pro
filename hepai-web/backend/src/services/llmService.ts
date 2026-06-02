import { z } from 'zod'
import {
  FALLBACK_ICEBREAKERS,
  FALLBACK_MATCH_REASON,
  FALLBACK_PROFILE,
  icebreakerDataSchema,
  matchReasonDataSchema,
  parseProfileDataSchema,
  type IcebreakerData,
  type IcebreakerRequest,
  type MatchReasonData,
  type MatchReasonRequest,
  type ParseProfileData,
  type ParseProfileRequest,
} from '../schemas/aiSchemas.js'
import { buildIcebreakerSystemPrompt, buildIcebreakerUserPrompt } from '../prompts/icebreakerPrompt.js'
import { buildMatchReasonSystemPrompt, buildMatchReasonUserPrompt } from '../prompts/matchReasonPrompt.js'
import { buildProfileSystemPrompt, buildProfileUserPrompt } from '../prompts/profilePrompt.js'

const LLM_TIMEOUT_MS = 15_000

function getConfig() {
  return {
    provider: process.env.LLM_PROVIDER?.trim() || '',
    apiKey: process.env.LLM_API_KEY?.trim() || '',
    baseUrl: (process.env.LLM_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: process.env.LLM_MODEL?.trim() || 'gpt-4o-mini',
  }
}

function isLlmConfigured(): boolean {
  const { provider, apiKey } = getConfig()
  return Boolean(provider && apiKey)
}

function isSupportedProvider(): boolean {
  const { provider } = getConfig()
  return provider === 'openai' || provider === 'openai-compatible'
}

function parseLlmJson<T>(content: string, schema: z.ZodType<T>): T | null {
  const trimmed = content.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  if (!jsonMatch) return null
  try {
    const parsed = JSON.parse(jsonMatch[0]) as unknown
    const result = schema.safeParse(parsed)
    if (!result.success) return null
    return result.data
  } catch {
    return null
  }
}

async function callOpenAiCompatibleJson<T>(
  system: string,
  user: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  const { apiKey, baseUrl, model } = getConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    })

    if (!res.ok) return null

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const content = json.choices?.[0]?.message?.content
    if (!content) return null
    return parseLlmJson(content, schema)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function generateIcebreakers(
  req: IcebreakerRequest,
): Promise<{ data: IcebreakerData; fallback: boolean }> {
  if (!isLlmConfigured() || !isSupportedProvider()) {
    return { data: { ...FALLBACK_ICEBREAKERS }, fallback: true }
  }

  const result = await callOpenAiCompatibleJson(
    buildIcebreakerSystemPrompt(),
    buildIcebreakerUserPrompt(req),
    icebreakerDataSchema,
  )
  if (!result) {
    return { data: { ...FALLBACK_ICEBREAKERS }, fallback: true }
  }

  return { data: result, fallback: false }
}

export async function generateProfileParse(
  req: ParseProfileRequest,
): Promise<{ data: ParseProfileData; fallback: boolean }> {
  if (!isLlmConfigured() || !isSupportedProvider()) {
    return { data: { ...FALLBACK_PROFILE }, fallback: true }
  }

  const result = await callOpenAiCompatibleJson(
    buildProfileSystemPrompt(),
    buildProfileUserPrompt(req),
    parseProfileDataSchema,
  )
  if (!result) {
    return { data: { ...FALLBACK_PROFILE }, fallback: true }
  }

  return { data: result, fallback: false }
}

export async function generateMatchReason(
  req: MatchReasonRequest,
): Promise<{ data: MatchReasonData; fallback: boolean }> {
  if (!isLlmConfigured() || !isSupportedProvider()) {
    return { data: { ...FALLBACK_MATCH_REASON }, fallback: true }
  }

  const result = await callOpenAiCompatibleJson(
    buildMatchReasonSystemPrompt(),
    buildMatchReasonUserPrompt(req),
    matchReasonDataSchema,
  )
  if (!result) {
    return { data: { ...FALLBACK_MATCH_REASON }, fallback: true }
  }

  return { data: result, fallback: false }
}
