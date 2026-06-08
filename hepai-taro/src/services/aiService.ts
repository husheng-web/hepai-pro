/**
 * AI Service — CloudBase 云函数集成
 *
 * 所有 AI 调用统一走 CloudBase cloud function "ai"（POST）。
 * 云函数内部连接 DeepSeek，失败时自动 fallback 到规则模板。
 * 前端不需要暴露任何 API Key。
 */
import { ICEBREAKERS } from '../data/mock'
import { mockAdapter } from './mockAdapter'
import { getCurrentActivity, getUserById } from '../store/selectors'
import { ok, fallbackResponse } from './request'
import type { ApiResponse } from './types'
import type { ServiceDeps } from './types'

const AI_TIMEOUT_MS = 15_000

// ─── Types ──────────────────────────────────────────────────────────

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
  baseReason?: string
  commonTags?: string[]
}

export type IcebreakerResult = {
  userId: string
  topics: string[]
  icebreakers: string[]
  tone: string
  riskNote: string
  isFallback: boolean
}

export type IcebreakerItem = {
  text: string
  scene: string
  tone: string
}

const LOCAL_FALLBACK_ICEBREAKERS: Omit<IcebreakerResult, 'userId'> = {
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

// ─── Payload builders ───────────────────────────────────────────────

function buildIcebreakerPayload(deps: ServiceDeps, userId: string) {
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
      supply: currentUser.supply ?? [],
      demand: currentUser.demand ?? [],
    },
    targetUser: {
      name: targetUser.name,
      title: targetUser.title ?? '',
      company: targetUser.company ?? '',
      industry: targetUser.industry ?? '',
      supply: targetUser.supply ?? [],
      demand: targetUser.demand ?? [],
    },
    activity: {
      name: activity?.name ?? '商务活动',
      scene: '线下会议社交',
    },
  }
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
    baseReason: targetUser.reason ?? '',
    commonTags: [],
  }
}

// ─── Mappers ────────────────────────────────────────────────────────

function mapIcebreakerResponse(userId: string, data: {
  items?: IcebreakerItem[]
  icebreakers?: string[]
  source?: string
}): IcebreakerResult {
  const isFallback = data.source === 'fallback' || !data.source || data.source !== 'ai'

  let icebreakers: string[]
  if (data.items && data.items.length > 0) {
    icebreakers = data.items.map((item) => item.text)
  } else if (data.icebreakers && data.icebreakers.length > 0) {
    icebreakers = data.icebreakers
  } else {
    icebreakers = LOCAL_FALLBACK_ICEBREAKERS.icebreakers
  }

  return {
    userId,
    topics: icebreakers,
    icebreakers,
    tone: isFallback ? 'fallback' : 'natural',
    riskNote: isFallback ? 'AI 暂时不可用，已使用基础模板生成。' : '由 AI 生成',
    isFallback,
  }
}

function mapMatchReasonData(
  data: {
    matchScore?: number
    reason?: string
    commonTopics?: string[]
    suggestedAction?: string
    source?: string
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

function mapProfileResult(data: Record<string, unknown>): ProfileParseResult {
  const fb = LOCAL_PROFILE_FALLBACK
  const isFallback = data.source === 'fallback' || !data.source || data.source !== 'ai'
  return {
    name: (data.name as string) ?? '',
    title: (data.title as string) ?? fb.title,
    company: (data.company as string) ?? '',
    industry: (data.industry as string) ?? fb.industry,
    supplyTags: Array.isArray(data.supplyTags) && data.supplyTags.length > 0
      ? data.supplyTags as string[]
      : fb.supplyTags,
    demandTags: Array.isArray(data.demandTags) && data.demandTags.length > 0
      ? data.demandTags as string[]
      : fb.demandTags,
    summary: (data.summary as string) ?? fb.summary,
    confidence: typeof data.confidence === 'number' ? data.confidence : fb.confidence,
    needManualReview: isFallback || (typeof data.confidence === 'number' && data.confidence < 0.7),
    isFallback,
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

// ─── Service factory ────────────────────────────────────────────────

export function createAiService(deps: ServiceDeps) {
  return {
    /**
     * AI 画像解析 — 从文本中提取商务画像
     * POST /ai/profile/parse → cloud function "ai" → action "parseProfile"
     */
    async parseProfile(payload: {
      text: string
      activityContext: { name: string; scene: string }
    }) {
      return mockAdapter(
        () => {
          return LOCAL_PROFILE_FALLBACK
        },
        undefined,
        {
          fallback: LOCAL_PROFILE_FALLBACK,
          http: {
            method: 'POST',
            path: '/ai/profile/parse',
            body: { text: payload.text, filesMeta: { activityContext: payload.activityContext } },
            token: true,
          },
          allowMockFallback: false,
        },
      )
    },

    /**
     * 生成破冰话题 — 为指定用户生成开场话题
     * POST /ai/icebreakers → cloud function "ai" → action "generateIcebreakers"
     */
    async generateIcebreakers(userId: string) {
      let httpBody: Record<string, unknown>
      try {
        httpBody = buildIcebreakerPayload(deps, userId)
      } catch {
        return ok({
          userId,
          ...LOCAL_FALLBACK_ICEBREAKERS,
        } as IcebreakerResult)
      }

      const res = await mockAdapter(
        () => {
          const topics = [...ICEBREAKERS].slice(0, 3)
          return {
            userId,
            topics,
            icebreakers: topics,
            tone: 'natural',
            riskNote: '基于本地 mock 数据生成。',
            isFallback: true,
          } as IcebreakerResult
        },
        undefined,
        {
          fallback: { userId, ...LOCAL_FALLBACK_ICEBREAKERS },
          http: {
            method: 'POST',
            path: '/ai/icebreakers',
            body: httpBody,
            token: true,
          },
          allowMockFallback: false,
        },
      )

      // 云函数不可用 / 无 Key / 网络失败 → 始终 fallback
      if (!res.success || !res.data) {
        console.log('[aiService] generateIcebreakers cloud failed, using fallback')
        return ok({
          userId,
          ...LOCAL_FALLBACK_ICEBREAKERS,
        } as IcebreakerResult)
      }

      // 映射云函数 { items, source } → 页面需要的 { icebreakers, isFallback }
      console.log('[aiService] raw response:', JSON.stringify(res.data).slice(0, 200))
      const normalized = mapIcebreakerResponse(userId, res.data as { items?: IcebreakerItem[]; icebreakers?: string[]; source?: string })
      console.log('[aiService] normalized result source:', normalized.isFallback ? 'fallback' : 'ai', 'count:', normalized.icebreakers.length)
      return ok(normalized)
    },

    /**
     * AI 匹配理由增强 — 生成深度推荐理由
     * POST /ai/match-reason → cloud function "ai" → action "enhanceMatchReason"
     */
    async enhanceMatchReason(userId: string) {
      let httpBody: MatchReasonRequestPayload
      try {
        httpBody = buildMatchReasonPayload(deps, userId)
      } catch {
        const result = LOCAL_MATCH_REASON_FALLBACK
        persistMatchReason(deps, userId, result)
        return fallbackResponse(result, '用户不存在')
      }

      return mockAdapter(
        () => {
          const user = deps.getState().users.find((u) => u.id === userId)
          const result: MatchReasonResult = {
            matchScore: user?.matchScore ?? 88,
            reason: user?.reason ?? '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。',
            commonTopics: user?.supply?.slice(0, 2) ?? ['业务合作', '资源对接'],
            suggestedAction: '建议发送约见卡，进行一次简短交流。',
            fallback: true,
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

    /**
     * [deprecated] 旧获取破冰话题接口 — 直接返回 mock
     */
    async getIcebreakers(
      userId: string,
      _options?: { preferAiBackend?: boolean },
    ) {
      if (_options?.preferAiBackend) {
        return this.generateIcebreakers(userId)
      }
      const topics = [...ICEBREAKERS].slice(0, 3)
      return ok({
        userId,
        topics,
        icebreakers: topics,
        tone: 'natural',
        riskNote: '基于本地数据生成。',
        isFallback: true,
      } as IcebreakerResult)
    },

    /**
     * [deprecated] 旧画像解析
     */
    async mockParseProfile(payload: {
      fileName?: string
      industry?: string
      title?: string
    }) {
      return this.parseProfile({
        text: `行业: ${payload.industry || ''}, 职位: ${payload.title || ''}`,
        activityContext: { name: '商务活动', scene: '线下会议社交' },
      })
    },
  }
}

export type AiService = ReturnType<typeof createAiService>
