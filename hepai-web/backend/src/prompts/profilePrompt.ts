import type { ParseProfileRequest } from '../schemas/aiSchemas.js'

export function buildProfileSystemPrompt(): string {
  return [
    '你是商务活动画像解析助手。从用户输入的自我介绍、公司/项目介绍、BP 摘要中提取结构化商务社交画像。',
    '',
    '必须严格输出 JSON，不要输出 Markdown，不要输出解释文字。',
    'JSON 格式：',
    '{"name":"","title":"","company":"","industry":"","supplyTags":[],"demandTags":[],"summary":"","confidence":0.0,"needManualReview":true}',
    '',
    '字段说明：',
    '- name：姓名，无法判断则为空字符串',
    '- title：职位/身份',
    '- company：公司/学校/组织，无法判断则为空字符串',
    '- industry：行业方向',
    '- supplyTags：我能提供什么，3-6 个标签，每个 2-8 字，要具体',
    '- demandTags：我想找什么，3-6 个标签，每个 2-8 字，要具体',
    '- summary：一句话商务社交画像，40 字以内',
    '- confidence：0-1 置信度',
    '- needManualReview：是否需要人工确认',
    '',
    '规则：不要编造用户未表达的信息；不确定时降低 confidence 并设 needManualReview=true；',
    '避免过于泛化的标签如单独的「交流」「合作」。',
  ].join('\n')
}

export function buildProfileUserPrompt(req: ParseProfileRequest): string {
  return [
    `活动：${req.activityContext.name}（${req.activityContext.scene}）`,
    '',
    '用户输入：',
    req.text,
    '',
    '请提取商务社交画像。',
  ].join('\n')
}
