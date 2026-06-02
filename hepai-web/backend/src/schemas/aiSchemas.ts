import { z } from 'zod'

export const userProfileSchema = z.object({
  name: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  supplyTags: z.array(z.string()),
  demandTags: z.array(z.string()),
})

export const activityContextSchema = z.object({
  name: z.string().min(1),
  scene: z.string().min(1),
})

export const icebreakerRequestSchema = z.object({
  currentUser: userProfileSchema,
  targetUser: userProfileSchema,
  activityContext: activityContextSchema,
  matchReason: z.string(),
})

export const icebreakerDataSchema = z.object({
  icebreakers: z.array(z.string()).length(3),
  tone: z.string(),
  riskNote: z.string(),
})

export const icebreakerResponseSchema = z.object({
  success: z.literal(true),
  data: icebreakerDataSchema,
  fallback: z.boolean(),
})

export type IcebreakerRequest = z.infer<typeof icebreakerRequestSchema>
export type IcebreakerData = z.infer<typeof icebreakerDataSchema>

export const FALLBACK_ICEBREAKERS: IcebreakerData = {
  icebreakers: [
    '可以从对方的行业经验切入，询问他最近关注的机会。',
    '可以围绕双方供需标签，聊一个具体合作场景。',
    '可以先从本次活动话题切入，再自然过渡到业务需求。',
  ],
  tone: 'fallback',
  riskNote: 'AI 暂时不可用，已使用本地模板生成。',
}

export const parseProfileRequestSchema = z.object({
  text: z.string().min(1),
  activityContext: activityContextSchema,
})

export const parseProfileDataSchema = z.object({
  name: z.string(),
  title: z.string(),
  company: z.string(),
  industry: z.string(),
  supplyTags: z.array(z.string()).min(1).max(8),
  demandTags: z.array(z.string()).min(1).max(8),
  summary: z.string(),
  confidence: z.number().min(0).max(1),
  needManualReview: z.boolean(),
})

export type ParseProfileRequest = z.infer<typeof parseProfileRequestSchema>
export type ParseProfileData = z.infer<typeof parseProfileDataSchema>

export const FALLBACK_PROFILE: ParseProfileData = {
  name: '',
  title: '商务社交参与者',
  company: '',
  industry: '商务服务 / 创新创业',
  supplyTags: ['资源对接', '项目合作', '产品交流'],
  demandTags: ['合作伙伴', '行业资源', '潜在客户'],
  summary: '希望在活动中发现潜在合作机会，并沉淀有效人脉。',
  confidence: 0.45,
  needManualReview: true,
}

export const matchReasonUserSchema = z.object({
  name: z.string(),
  title: z.string(),
  company: z.string(),
  industry: z.string(),
  supplyTags: z.array(z.string()),
  demandTags: z.array(z.string()),
})

export const matchReasonRequestSchema = z.object({
  currentUser: matchReasonUserSchema,
  targetUser: matchReasonUserSchema,
  activityContext: activityContextSchema,
})

export const matchReasonDataSchema = z.object({
  matchScore: z.number().min(0).max(100),
  reason: z.string().min(1),
  commonTopics: z.array(z.string()).min(2).max(4),
  suggestedAction: z.string().min(1),
})

export type MatchReasonRequest = z.infer<typeof matchReasonRequestSchema>
export type MatchReasonData = z.infer<typeof matchReasonDataSchema>

export const FALLBACK_MATCH_REASON: MatchReasonData = {
  matchScore: 80,
  reason: '你的供给与对方需求存在一定匹配，可以从双方共同关注的业务场景切入交流。',
  commonTopics: ['业务合作', '资源对接', '产品交流'],
  suggestedAction: '建议发送约见卡，进行一次简短交流。',
}
