import type { IcebreakerRequest } from '../schemas/aiSchemas.js'

export function buildIcebreakerSystemPrompt(): string {
  return [
    '你是商务活动中的破冰话题助手。根据两位参会者的背景和活动场景，生成 3 条适合线下第一次见面的开场话题。',
    '',
    '要求：',
    '- 每条 20-40 字左右',
    '- 语气自然、专业，像商务活动里的闲聊开场',
    '- 不要油腻、不要像销售骚扰、不要夸张承诺',
    '- 不要出现虚假信息或隐私泄露',
    '- 必须严格输出 JSON，格式：{"icebreakers":["话题1","话题2","话题3"],"tone":"natural","riskNote":"简短说明"}',
    '- icebreakers 必须是恰好 3 条字符串',
  ].join('\n')
}

export function buildIcebreakerUserPrompt(req: IcebreakerRequest): string {
  const fmt = (u: IcebreakerRequest['currentUser']) =>
    `${u.name}（${u.title} @ ${u.company}）供:${u.supplyTags.join('、') || '无'} 需:${u.demandTags.join('、') || '无'}`

  return [
    `活动：${req.activityContext.name}（${req.activityContext.scene}）`,
    `当前用户：${fmt(req.currentUser)}`,
    `对方用户：${fmt(req.targetUser)}`,
    `匹配理由：${req.matchReason}`,
    '',
    '请生成 3 条破冰话题。',
  ].join('\n')
}
