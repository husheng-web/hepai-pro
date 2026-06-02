import type { MatchReasonRequest } from '../schemas/aiSchemas.js'

export function buildMatchReasonSystemPrompt(): string {
  return [
    '你是商务活动场景下的匹配推荐助手。根据双方供需标签与活动背景，生成自然、有说服力的匹配推荐理由。',
    '',
    '必须严格输出 JSON，不要输出 Markdown，不要输出解释文字。',
    'JSON 格式：',
    '{"matchScore":0,"reason":"","commonTopics":[],"suggestedAction":""}',
    '',
    '字段说明：',
    '- matchScore：0-100 匹配度，诚实评估，一般匹配不要夸大',
    '- reason：推荐理由，50-90 字，说明双方供需如何关联、可从什么角度切入交流',
    '- commonTopics：2-4 个短标签（每个 2-8 字），双方可聊的共同话题',
    '- suggestedAction：下一步行动建议，30 字以内',
    '',
    '规则：',
    '- 不要编造用户未表达的信息',
    '- 不要夸张承诺或写销售广告',
    '- 不要用「你们非常适合合作」等空泛表达',
    '- 语气像活动现场的自然推荐，不像营销文案',
    '- 匹配度一般时也要诚实表达，不要强行夸大',
  ].join('\n')
}

function formatUser(label: string, u: MatchReasonRequest['currentUser']): string {
  return [
    `${label}：`,
    `- 姓名：${u.name || '（未提供）'}`,
    `- 职位：${u.title || '（未提供）'}`,
    `- 公司：${u.company || '（未提供）'}`,
    `- 行业：${u.industry || '（未提供）'}`,
    `- 供给：${u.supplyTags.length ? u.supplyTags.join('、') : '（未提供）'}`,
    `- 需求：${u.demandTags.length ? u.demandTags.join('、') : '（未提供）'}`,
  ].join('\n')
}

export function buildMatchReasonUserPrompt(req: MatchReasonRequest): string {
  return [
    `活动：${req.activityContext.name}（${req.activityContext.scene}）`,
    '',
    formatUser('当前用户', req.currentUser),
    '',
    formatUser('目标用户', req.targetUser),
    '',
    '请生成匹配推荐理由。',
  ].join('\n')
}
