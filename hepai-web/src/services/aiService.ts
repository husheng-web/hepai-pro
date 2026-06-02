/**
 * Phase 5 stub paths (server :3000): options.http — /ai/icebreakers, /ai/profile/parse, /ai/match-reason
 * Phase 8A–8C real AI (:8787): VITE_AI_API_BASE_URL + /ai/icebreakers | /parse-profile | /match-reason
 * 统一：15s timeout、fallbackResponse/LOCAL_*_FALLBACK、稳定字段默认值
 */
import { ICEBREAKERS } from '../data/mock'
import { mockAdapter } from './mockAdapter'
import { getCurrentActivity, getUserById } from '../store/selectors'
import { aiConfig } from './config'
import { ok, fallbackResponse } from './request'
import type { ApiResponse } from './types'
import type { ServiceDeps } from './types'

const AI_TIMEOUT_MS = 15_000

export type ProfileParseResult = {
  name: string
  title: string
  company: string
  industry: string
  supplyTags: string[]
  demandTags: string[]
  summary: string
  confidence: number
  needManualReview: boolean
  isFallback: boolean
}

export const LOCAL_PROFILE_FALLBACK: ProfileParseResult = {
  name: '',
  title: '商务社交参与者',
  company: '',
  industry: '商务服务 / 创新创业',
  supplyTags: ['资源对接', '项目合作', '产品交流'],
  demandTags: ['合作伙伴', '行业资源', '潜在客户'],
  summary: '希望在活动中发现潜在合作机会，并沉淀有效人脉。',
  confidence: 0.45,
  needManualReview: true,
  isFallback: true,
}

export type MatchReasonResult = {
  matchScore: number
  reason: string
  commonTopics: string[]
  suggestedAction: string
  fallback: boolean
}

export const LOCAL_MATCH_REASON_FALLBACK: MatchReasonResult = {
  matchScore: 80,
  reason: '你的供给与对方需求存在一定匹配，可以从双方共同关注的业务场景切入交流。',
  commonTopics: ['业务合作', '资源对接', '产品交流'],
  suggestedAction: '建议发送约见卡，进行一次简短交流。',
  fallback: true,
}

export type MatchReasonRequestPayload = {
  currentUser: {
    name: string
    title: string
    company: string
    industry: string
    supplyTags: string[]
    demandTags: string[]
  }
  targetUser: {
    name: string
    title: string
    company: string
    industry: string
    supplyTags: string[]
    demandTags: string[]
  }
  activityContext: { name: string; scene: string }
}

export type IcebreakerResult = {
  userId: string
  topics: string[]
  icebreakers: string[]
  tone: string
  riskNote: string
  isFallback: boolean
}

const LOCAL_FALLBACK: Omit<IcebreakerResult, 'userId'> = {
  topics: [
    '可以从对方的行业经验切入，询问他最近关注的机会。',
    '可以围绕双方供需标签，聊一个具体合作场景。',
    '可以先从本次活动话题切入，再自然过渡到业务需求。',
  ],
  icebreakers: [
    '可以从对方的行业经验切入，询问他最近关注的机会。',
    '可以围绕双方供需标签，聊一个具体合作场景。',
    '可以先从本次活动话题切入，再自然过渡到业务需求。',
  ],
  tone: 'fallback',
  riskNote: 'AI 暂时不可用，已使用本地模板生成。',
  isFallback: true,
}

function buildMatchReasonPayload(deps: ServiceDeps, userId: string): MatchReasonRequestPayload {
  const state = deps.getState()
  const currentUser = state.currentUser
  const targetUser = getUserById(state, userId)
  const activity = getCurrentActivity(state)

  if (!targetUser) {
    throw new Error('用户不存在')
  }

  return {
    currentUser: {
      name: currentUser.name,
      title: currentUser.title ?? '',
      company: currentUser.company ?? '',
      industry: currentUser.industry ?? '',
      supplyTags: currentUser.supply ?? [],
      demandTags: currentUser.demand ?? [],
    },
    targetUser: {
      name: targetUser.name,
      title: targetUser.title ?? '',
      company: targetUser.company ?? '',
      industry: targetUser.industry ?? '',
      supplyTags: targetUser.supply ?? [],
      demandTags: targetUser.demand ?? [],
    },
    activityContext: {
      name: activity?.name ?? '商务活动',
      scene: '线下会议社交',
    },
  }
}

function mapMatchReasonData(
  data: {
    matchScore?: number
    reason?: string
    commonTopics?: string[]
    suggestedAction?: string
  },
  fallback: boolean,
): MatchReasonResult {
  const fb = LOCAL_MATCH_REASON_FALLBACK
  return {
    matchScore: data.matchScore ?? fb.matchScore,
    reason: data.reason ?? fb.reason,
    commonTopics: data.commonTopics?.length ? data.commonTopics : fb.commonTopics,
    suggestedAction: data.suggestedAction ?? fb.suggestedAction,
    fallback,
  }
}

function persistMatchReason(deps: ServiceDeps, userId: string, result: MatchReasonResult) {
  deps.dispatch({
    type: 'SET_AI_MATCH_REASON',
    payload: {
      userId,
      matchScore: result.matchScore,
      reason: result.reason,
      commonTopics: result.commonTopics,
      suggestedAction: result.suggestedAction,
      fallback: result.fallback,
    },
  })
}

async function fetchMatchReason(
  payload: MatchReasonRequestPayload,
): Promise<ApiResponse<MatchReasonResult>> {
  const baseUrl = aiConfig.aiApiBaseUrl.replace(/\/$/, '')
  if (!baseUrl) {
    return fallbackResponse(LOCAL_MATCH_REASON_FALLBACK, 'AI backend 未配置')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/ai/match-reason`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!res.ok) {
      return fallbackResponse(LOCAL_MATCH_REASON_FALLBACK, `HTTP ${res.status}`)
    }

    const json = (await res.json()) as {
      success?: boolean
      data?: {
        matchScore: number
        reason: string
        commonTopics: string[]
        suggestedAction: string
      }
      fallback?: boolean
    }

    if (json.success && json.data) {
      return ok(mapMatchReasonData(json.data, Boolean(json.fallback)))
    }

    return fallbackResponse(LOCAL_MATCH_REASON_FALLBACK, '响应格式无效')
  } catch (e) {
    const msg = e instanceof Error ? e.message : '请求失败'
    return fallbackResponse(LOCAL_MATCH_REASON_FALLBACK, msg)
  } finally {
    clearTimeout(timer)
  }
}

function buildPayload(deps: ServiceDeps, userId: string) {
  const state = deps.getState()
  const currentUser = state.currentUser
  const targetUser = getUserById(state, userId)
  const activity = getCurrentActivity(state)

  if (!targetUser) {
    throw new Error('用户不存在')
  }

  return {
    currentUser: {
      name: currentUser.name,
      title: currentUser.title,
      company: currentUser.company,
      supplyTags: currentUser.supply ?? [],
      demandTags: currentUser.demand ?? [],
    },
    targetUser: {
      name: targetUser.name,
      title: targetUser.title,
      company: targetUser.company,
      supplyTags: targetUser.supply ?? [],
      demandTags: targetUser.demand ?? [],
    },
    activityContext: {
      name: activity?.name ?? '商务活动',
      scene: '线下会议社交',
    },
    matchReason:
      targetUser.reason ??
      '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。',
  }
}

function mapResponse(userId: string, data: {
  icebreakers: string[]
  tone: string
  riskNote: string
}, fallback: boolean): IcebreakerResult {
  return {
    userId,
    topics: data.icebreakers,
    icebreakers: data.icebreakers,
    tone: data.tone,
    riskNote: data.riskNote,
    isFallback: fallback,
  }
}

async function fetchAiBackend(
  deps: ServiceDeps,
  userId: string,
): Promise<ApiResponse<IcebreakerResult>> {
  const baseUrl = aiConfig.aiApiBaseUrl.replace(/\/$/, '')
  if (!baseUrl) {
    return fallbackResponse(
      { userId, ...LOCAL_FALLBACK },
      'AI backend 未配置',
    )
  }

  let payload
  try {
    payload = buildPayload(deps, userId)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '用户不存在'
    return fallbackResponse({ userId, ...LOCAL_FALLBACK }, msg)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/ai/icebreakers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!res.ok) {
      return fallbackResponse({ userId, ...LOCAL_FALLBACK }, `HTTP ${res.status}`)
    }

    const json = (await res.json()) as {
      success?: boolean
      data?: { icebreakers: string[]; tone: string; riskNote: string }
      fallback?: boolean
    }

    if (json.success && json.data?.icebreakers?.length === 3) {
      return ok(
        mapResponse(userId, json.data, Boolean(json.fallback)),
      )
    }

    return fallbackResponse({ userId, ...LOCAL_FALLBACK }, '响应格式无效')
  } catch (e) {
    const msg = e instanceof Error ? e.message : '请求失败'
    return fallbackResponse({ userId, ...LOCAL_FALLBACK }, msg)
  } finally {
    clearTimeout(timer)
  }
}

function mockResult(userId: string): IcebreakerResult {
  const topics = [...ICEBREAKERS].slice(0, 3)
  return {
    userId,
    topics,
    icebreakers: topics,
    tone: 'natural',
    riskNote: '基于本地 mock 数据生成。',
    isFallback: true,
  }
}

async function fetchProfileParse(
  payload: {
    text: string
    activityContext: { name: string; scene: string }
  },
): Promise<ApiResponse<ProfileParseResult>> {
  const baseUrl = aiConfig.aiApiBaseUrl.replace(/\/$/, '')
  if (!baseUrl) {
    return fallbackResponse(LOCAL_PROFILE_FALLBACK, 'AI backend 未配置')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/ai/parse-profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!res.ok) {
      return fallbackResponse(LOCAL_PROFILE_FALLBACK, `HTTP ${res.status}`)
    }

    const json = (await res.json()) as {
      success?: boolean
      data?: {
        name: string
        title: string
        company: string
        industry: string
        supplyTags: string[]
        demandTags: string[]
        summary: string
        confidence: number
        needManualReview: boolean
      }
      fallback?: boolean
    }

    if (json.success && json.data) {
      const d = json.data
      return ok({
        name: d.name ?? '',
        title: d.title ?? LOCAL_PROFILE_FALLBACK.title,
        company: d.company ?? '',
        industry: d.industry ?? LOCAL_PROFILE_FALLBACK.industry,
        supplyTags: d.supplyTags?.length ? d.supplyTags : LOCAL_PROFILE_FALLBACK.supplyTags,
        demandTags: d.demandTags?.length ? d.demandTags : LOCAL_PROFILE_FALLBACK.demandTags,
        summary: d.summary ?? LOCAL_PROFILE_FALLBACK.summary,
        confidence: d.confidence ?? LOCAL_PROFILE_FALLBACK.confidence,
        needManualReview: d.needManualReview ?? true,
        isFallback: Boolean(json.fallback),
      })
    }

    return fallbackResponse(LOCAL_PROFILE_FALLBACK, '响应格式无效')
  } catch (e) {
    const msg = e instanceof Error ? e.message : '请求失败'
    return fallbackResponse(LOCAL_PROFILE_FALLBACK, msg)
  } finally {
    clearTimeout(timer)
  }
}

export function createAiService(deps: ServiceDeps) {
  return {
    async parseProfile(payload: {
      text: string
      activityContext: { name: string; scene: string }
    }) {
      return fetchProfileParse(payload)
    },

    async getIcebreakers(
      userId: string,
      options?: { preferAiBackend?: boolean },
    ) {
      if (options?.preferAiBackend && aiConfig.aiApiBaseUrl) {
        return fetchAiBackend(deps, userId)
      }

      return ok(mockResult(userId))
    },

    async mockParseProfile(payload: {
      fileName?: string
      industry?: string
      title?: string
    }) {
      return mockAdapter(
        () => ({
          confidence: 0.86,
          parsed: {
            industry: payload.industry ?? '科技互联网',
            title: payload.title ?? '产品总监',
            supply: ['产品设计', '团队管理'],
            demand: ['A轮融资', '渠道合作'],
          },
          source: payload.fileName ?? 'upload.pdf',
        }),
        undefined,
        {
          http: {
            method: 'POST',
            path: '/ai/profile/parse',
            body: payload,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    async enhanceMatchReason(userId: string) {
      if (aiConfig.aiApiBaseUrl) {
        try {
          const payload = buildMatchReasonPayload(deps, userId)
          const res = await fetchMatchReason(payload)
          const result = res.data ?? LOCAL_MATCH_REASON_FALLBACK
          persistMatchReason(deps, userId, result)
          return { ...res, data: result }
        } catch {
          const result = LOCAL_MATCH_REASON_FALLBACK
          persistMatchReason(deps, userId, result)
          return fallbackResponse(result, '请求失败')
        }
      }

      let httpBody: MatchReasonRequestPayload | { userId: string } = { userId }
      try {
        httpBody = buildMatchReasonPayload(deps, userId)
      } catch {
        httpBody = { userId }
      }

      return mockAdapter(
        () => {
          const user = deps.getState().users.find((u) => u.id === userId)
          const result: MatchReasonResult = {
            matchScore: user?.matchScore ?? 88,
            reason:
              user?.reason ??
              '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。',
            commonTopics: user?.supply?.slice(0, 2) ?? ['业务合作', '资源对接'],
            suggestedAction: '建议发送约见卡，进行一次简短交流。',
            fallback: false,
          }
          persistMatchReason(deps, userId, result)
          return result
        },
        undefined,
        {
          fallback: LOCAL_MATCH_REASON_FALLBACK,
          http: {
            method: 'POST',
            path: '/ai/match-reason',
            body: httpBody,
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },
  }
}

export type AiService = ReturnType<typeof createAiService>
