/**
 * AI 云函数 — DeepSeek 集成
 *
 * 环境变量（微信云开发 → 云函数 → 环境变量）：
 *   DEEPSEEK_API_KEY   DeepSeek API Key
 *   DEEPSEEK_BASE_URL  (可选) 默认 https://api.deepseek.com/v1
 *
 * 调用 DeepSeek Chat Completions API，要求 JSON 结构化输出。
 * 失败时自动 fallback 到规则模板，不阻断主流程。
 */

const fetch = require('node-fetch')

const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1'
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || ''
const AI_TIMEOUT_MS = 12000

const ICEBREAKER_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          scene: { type: 'string', enum: ['opening', 'common_interest', 'industry'] },
          tone: { type: 'string', enum: ['professional', 'casual', 'warm'] },
        },
        required: ['text', 'scene', 'tone'],
      },
    },
  },
  required: ['items'],
}

const PROFILE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    company: { type: 'string' },
    industry: { type: 'string' },
    supplyTags: { type: 'array', items: { type: 'string' } },
    demandTags: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: ['title', 'industry', 'supplyTags', 'demandTags', 'summary'],
}

const MATCH_REASON_SCHEMA = {
  type: 'object',
  properties: {
    reason: { type: 'string' },
    commonTopics: { type: 'array', items: { type: 'string' } },
    suggestedAction: { type: 'string' },
  },
  required: ['reason', 'commonTopics', 'suggestedAction'],
}

function ok(data, message) {
  return { success: true, data, message }
}

function fallback(data, message) {
  return { success: true, data: { ...data, source: 'fallback' }, message: message || 'AI 暂不可用，已返回备用结果' }
}

function fail(code, message) {
  return { success: false, error: message, code }
}

/** 安全打印：隐藏 API Key */
function safeEnvInfo() {
  return {
    hasKey: !!DEEPSEEK_API_KEY,
    keyPrefix: DEEPSEEK_API_KEY ? DEEPSEEK_API_KEY.slice(0, 4) + '***' : '(none)',
    baseUrl: DEEPSEEK_BASE_URL,
  }
}

/**
 * 调用 DeepSeek Chat Completions API
 * @param {object} opts - { systemPrompt, userPrompt, responseSchema }
 * @returns {Promise<object|null>} 解析后的 JSON 对象，失败返回 null
 */
async function callDeepSeek({ systemPrompt, userPrompt, responseSchema }) {
  if (!DEEPSEEK_API_KEY) {
    console.log('[ai] no API key configured, using fallback')
    return null
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    const body = {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 1200,
      response_format: { type: 'json_object' },
    }

    console.log('[ai] calling DeepSeek', { model: body.model, promptLen: userPrompt.length })

    const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.error('[ai] DeepSeek HTTP error', res.status, errText.slice(0, 200))
      return null
    }

    const json = await res.json()
    const content = json?.choices?.[0]?.message?.content
    if (!content) {
      console.error('[ai] DeepSeek empty response')
      return null
    }

    const parsed = JSON.parse(content)
    const preview = JSON.stringify(parsed).slice(0, 300)
    console.log('[ai] DeepSeek content parsed, preview:', preview)
    return parsed
  } catch (e) {
    if (e.name === 'AbortError') {
      console.error('[ai] DeepSeek timeout')
    } else if (e instanceof SyntaxError) {
      console.error('[ai] DeepSeek JSON parse error', e.message.slice(0, 100))
    } else {
      console.error('[ai] DeepSeek call error', e.message?.slice(0, 200))
    }
    return null
  } finally {
    clearTimeout(timer)
  }
}

// ─── Fallback generators ────────────────────────────────────────────

function fallbackIcebreakers(targetUser, currentUser, activity) {
  const targetName = targetUser?.name || '对方'
  const currentIndustry = currentUser?.industry || '行业'
  const targetIndustry = targetUser?.industry || '行业'
  const activityName = activity?.name || '本次活动'

  const baseItems = [
    {
      text: `可以从${targetIndustry}的发展趋势切入，询问${targetName}最近关注的机会。`,
      scene: 'industry',
      tone: 'professional',
    },
    {
      text: `围绕${activityName}的话题展开，分享你的见解并邀请${targetName}补充看法。`,
      scene: 'common_interest',
      tone: 'casual',
    },
    {
      text: `结合你${currentIndustry}的经验，聊一个具体的合作场景，看双方资源如何互补。`,
      scene: 'opening',
      tone: 'professional',
    },
  ]

  return { items: baseItems, source: 'fallback' }
}

function fallbackProfileParse(text) {
  const keywords = {
    supplyTags: ['资源对接', '项目合作', '产品交流'],
    demandTags: ['合作伙伴', '行业资源', '潜在客户'],
  }

  const keywordMap = {
    '融资': { supply: ['融资服务'], demand: ['投资机会'] },
    '设计': { supply: ['设计咨询', 'UI/UX'], demand: [] },
    '供应链': { supply: ['供应链管理'], demand: ['供应链资源'] },
    '渠道': { supply: ['渠道资源'], demand: ['渠道合作'] },
    'AI': { supply: ['AI能力'], demand: ['AI合作'] },
    '品牌': { supply: ['品牌策划'], demand: ['品牌合作'] },
    '产品': { supply: ['产品设计'], demand: ['产品合作'] },
    '客户': { supply: ['客户资源'], demand: ['获客渠道'] },
    '投资': { supply: ['投资能力'], demand: ['融资需求'] },
    '技术': { supply: ['技术方案'], demand: ['技术合作'] },
    '出海': { supply: ['出海经验'], demand: ['出海支持'] },
    '销售': { supply: ['销售渠道'], demand: ['渠道拓展'] },
  }

  let detectedSupply = []
  let detectedDemand = []

  for (const [kw, tags] of Object.entries(keywordMap)) {
    if (text.includes(kw)) {
      detectedSupply.push(...tags.supply)
      detectedDemand.push(...tags.demand)
    }
  }

  const supplyTags = [...new Set([...detectedSupply, ...keywords.supplyTags])].slice(0, 5)
  const demandTags = [...new Set([...detectedDemand, ...keywords.demandTags])].slice(0, 5)

  return {
    title: '商务社交参与者',
    company: '',
    industry: '商务服务 / 创新创业',
    supplyTags,
    demandTags,
    summary: '希望在活动中发现潜在合作机会，并沉淀有效人脉。',
    confidence: 0.45,
    source: 'fallback',
  }
}

function fallbackMatchReason(currentUser, targetUser, baseReason, commonTags) {
  const supply = targetUser?.supplyTags || targetUser?.supply || []
  const demand = targetUser?.demandTags || targetUser?.demand || []
  const topics = [...(commonTags || []), ...supply.slice(0, 2), ...demand.slice(0, 1)].filter((t, i, arr) => arr.indexOf(t) === i).slice(0, 4)

  return {
    reason: baseReason || '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。',
    commonTopics: topics.length > 0 ? topics : ['业务合作', '资源对接', '产品交流'],
    suggestedAction: '建议发送约见卡，进行一次简短交流。',
    source: 'fallback',
  }
}

// ─── Robust response parser ───────────────────────────────────────

/**
 * 从 AI 返回的 JSON 中健壮地提取 items 数组。
 * 兼容多种返回结构：
 *   { items: [...] }            — 标准格式
 *   { icebreakers: [...] }      — 字段名变体
 *   { topics: [...] }           — 字段名变体
 *   { suggestions: [...] }      — 字段名变体
 *   { result: { items: [...] } } — 嵌套包装
 *   { data: { items: [...] } }  — 嵌套包装
 *   [...]                        — 直接数组
 *   { 话题: [...] }             — 中文字段名
 * @param {*} parsed - DeepSeek 返回的 JSON 解析结果
 * @returns {Array|null} 标准化后的 items 数组，或 null
 */
function extractItems(parsed) {
  if (!parsed) return null

  // 1) 直接数组
  if (Array.isArray(parsed)) {
    console.log('[ai] extractItems: direct array, len:', parsed.length)
    return parsed
  }

  // 2) 尝试常见字段名
  const candidateKeys = ['items', 'icebreakers', 'topics', 'suggestions', 'results', 'messages']
  const chineseKeys = ['话术', '话题', '建议', '结果', '破冰']
  const allKeys = [...candidateKeys, ...chineseKeys]

  // 3) 如果被 nested 对象包裹，先解一层
  const inner = parsed.response || parsed.result || parsed.data || parsed

  for (const key of allKeys) {
    const arr = inner[key]
    if (Array.isArray(arr) && arr.length > 0) {
      console.log('[ai] extractItems: found via key "' + key + '", len:', arr.length)
      return arr
    }
  }

  // 4) 如果 parsed != inner，也在 parsed 自身找一次
  if (inner !== parsed) {
    for (const key of allKeys) {
      const arr = parsed[key]
      if (Array.isArray(arr) && arr.length > 0) {
        console.log('[ai] extractItems: found via top-level key "' + key + '", len:', arr.length)
        return arr
      }
    }
  }

  // 5) 在对象所有 value 中找第一个数组
  if (typeof inner === 'object' && !Array.isArray(inner)) {
    for (const val of Object.values(inner)) {
      if (Array.isArray(val) && val.length > 0) {
        console.log('[ai] extractItems: found via first-array strategy, len:', val.length)
        return val
      }
    }
  }

  console.log('[ai] extractItems: unable to find items')
  return null
}

/**
 * 标准化单个 item，兼容各种字段名。
 * @param {*} item
 * @returns {{ text: string, scene: string, tone: string }|null}
 */
function normalizeItem(item) {
  if (!item || typeof item !== 'object') return null
  const text = item.text || item.content || item.message || item.sentence || item.话术 || item.内容 || item.建议 || ''
  const scene = item.scene || item.type || item.category || item.场景 || item.类型 || 'opening'
  const tone = item.tone || item.style || item.语气 || item.风格 || 'professional'
  if (!text) return null
  return {
    text: String(text).trim(),
    scene: normalizeScene(scene),
    tone: normalizeTone(tone),
  }
}

function normalizeScene(val) {
  const v = String(val).toLowerCase()
  if (v.includes('open') || v.includes('开场') || v.includes('开场白')) return 'opening'
  if (v.includes('common') || v.includes('interest') || v.includes('共同') || v.includes('兴趣')) return 'common_interest'
  if (v.includes('industry') || v.includes('行业') || v.includes('专业')) return 'industry'
  return 'opening'
}

function normalizeTone(val) {
  const v = String(val).toLowerCase()
  if (v.includes('prof') || v.includes('专业') || v.includes('正式')) return 'professional'
  if (v.includes('cas') || v.includes('轻松') || v.includes('随性')) return 'casual'
  if (v.includes('warm') || v.includes('亲切') || v.includes('温暖')) return 'warm'
  return 'professional'
}

// ─── Action handlers ────────────────────────────────────────────────

async function handleGenerateIcebreakers(payload) {
  const { currentUser, targetUser, activity } = payload || {}

  if (!targetUser?.name) {
    return fallbackIcebreakers(targetUser || {}, currentUser || {}, activity || {})
  }

  const systemPrompt = `你是一个商务社交助手，帮助用户在行业会议中自然地破冰。根据双方的信息生成 3 条破冰话题。
每条话题包含：text（话术文本）、scene（opening/common_interest/industry之一）、tone（professional/casual/warm之一）。
返回 JSON，严格遵循 schema。话术用中文，每条 20-60 字。`

  const userPrompt = JSON.stringify({
    currentUser: {
      name: currentUser?.name || '我',
      title: currentUser?.title || '',
      company: currentUser?.company || '',
      industry: currentUser?.industry || '',
      supplyTags: currentUser?.supplyTags || currentUser?.supply || [],
      demandTags: currentUser?.demandTags || currentUser?.demand || [],
    },
    targetUser: {
      name: targetUser?.name || '',
      title: targetUser?.title || '',
      company: targetUser?.company || '',
      industry: targetUser?.industry || '',
      supplyTags: targetUser?.supplyTags || targetUser?.supply || [],
      demandTags: targetUser?.demandTags || targetUser?.demand || [],
    },
    activity: {
      name: activity?.name || '商务活动',
      scene: activity?.scene || '线下会议社交',
    },
  })

  const result = await callDeepSeek({ systemPrompt, userPrompt, responseSchema: ICEBREAKER_SCHEMA })

  if (result) {
    const rawItems = extractItems(result)
    if (rawItems && rawItems.length > 0) {
      const normalized = rawItems.map(normalizeItem).filter(Boolean)
      if (normalized.length > 0) {
        console.log('[ai] source ai returned, count:', normalized.length)
        return { items: normalized.slice(0, 3), source: 'ai' }
      }
      console.log('[ai] items exist but all failed normalization')
    } else {
      console.log('[ai] no extractable items from DeepSeek response')
    }
  } else {
    console.log('[ai] callDeepSeek returned null, fallback')
  }

  return fallbackIcebreakers(targetUser, currentUser, activity)
}

async function handleParseProfile(payload) {
  const { text, filesMeta } = payload || {}

  if (!text && !filesMeta) {
    return fallbackProfileParse('')
  }

  const systemPrompt = `你是一个商务画像解析助手。从用户的文字介绍中提取商务画像信息。
返回严格 JSON：
{
  "title": "职位",
  "company": "公司",
  "industry": "行业",
  "supplyTags": ["能提供的资源/服务（最多5个）"],
  "demandTags": ["需要的资源/服务（最多5个）"],
  "summary": "一句话介绍（30-80字）",
  "confidence": 0.5-1.0 的置信度
}
如果某个字段无法从文本中提取，使用合理的默认值。`

  const userPrompt = text || JSON.stringify(filesMeta || {})

  const result = await callDeepSeek({ systemPrompt, userPrompt, responseSchema: PROFILE_SCHEMA })

  if (result) {
    console.log('[ai] profile raw keys:', Object.keys(result).join(','))
    const title = result.title || result.职位 || result.position || result.role || ''
    const company = result.company || result.公司 || result.organization || ''
    const industry = result.industry || result.行业 || result.领域 || ''
    const supplyTags = result.supplyTags || result.供给 || result.能提供 || result.supply || []
    const demandTags = result.demandTags || result.需求 || result.需要 || result.demand || []
    const summary = result.summary || result.简介 || result.摘要 || result.总结 || ''
    const confidence = typeof result.confidence === 'number' ? result.confidence
      : typeof result.置信度 === 'number' ? result.置信度
      : 0.7

    if (title || industry) {
      console.log('[ai] source ai returned for profile')
      return {
        title: title || '商务社交参与者',
        company: company || '',
        industry: industry || '商务服务 / 创新创业',
        supplyTags: Array.isArray(supplyTags) ? supplyTags.slice(0, 5) : ['资源对接'],
        demandTags: Array.isArray(demandTags) ? demandTags.slice(0, 5) : ['合作伙伴'],
        summary: summary || '',
        confidence,
        source: 'ai',
      }
    }
    console.log('[ai] profile has no title/industry, fallback')
  }

  return fallbackProfileParse(text || '')
}

async function handleEnhanceMatchReason(payload) {
  const { currentUser, targetUser, baseReason, commonTags } = payload || {}

  if (!targetUser?.name || !currentUser?.name) {
    return fallbackMatchReason(currentUser || {}, targetUser || {}, baseReason, commonTags || [])
  }

  const systemPrompt = `你是一个商务匹配助手。根据双方的用户信息、基础推荐理由和共同标签，生成增强版推荐理由。
返回严格 JSON：
{
  "reason": "推荐的核心理由（40-100字）",
  "commonTopics": ["3-5个共同话题"],
  "suggestedAction": "建议的下一步行动（15-30字）"
}`

  const userPrompt = JSON.stringify({
    currentUser: {
      name: currentUser?.name || '',
      title: currentUser?.title || '',
      company: currentUser?.company || '',
      industry: currentUser?.industry || '',
      supplyTags: currentUser?.supplyTags || currentUser?.supply || [],
      demandTags: currentUser?.demandTags || currentUser?.demand || [],
    },
    targetUser: {
      name: targetUser?.name || '',
      title: targetUser?.title || '',
      company: targetUser?.company || '',
      industry: targetUser?.industry || '',
      supplyTags: targetUser?.supplyTags || targetUser?.supply || [],
      demandTags: targetUser?.demandTags || targetUser?.demand || [],
    },
    baseReason: baseReason || '',
    commonTags: commonTags || [],
  })

  const result = await callDeepSeek({ systemPrompt, userPrompt, responseSchema: MATCH_REASON_SCHEMA })

  if (result) {
    console.log('[ai] match reason raw keys:', Object.keys(result).join(','))
    const reason = result.reason || result.理由 || result.原因 || result.推荐理由 || ''
    const commonTopics = result.commonTopics || result.topics || result.共同话题 || result.话题 || []
    const suggestedAction = result.suggestedAction || result.action || result.建议 || result.建议行动 || ''

    if (reason || commonTopics.length > 0) {
      console.log('[ai] source ai returned for match reason')
      return {
        reason: reason || '双方在业务方向与资源互补方面具有较高匹配潜力，建议优先安排线下约见。',
        commonTopics: Array.isArray(commonTopics) ? commonTopics.slice(0, 5) : [],
        suggestedAction: suggestedAction || '建议发送约见卡，进行一次简短交流。',
        source: 'ai',
      }
    }
    console.log('[ai] match reason no valid fields, fallback')
  }

  return fallbackMatchReason(currentUser, targetUser, baseReason, commonTags || [])
}

// ─── 入口 ───────────────────────────────────────────────────────────

exports.main = async (event, context) => {
  const action = event?.action
  const payload = event?.payload

  console.log('[ai] action:', action)
  console.log('[ai] env:', JSON.stringify(safeEnvInfo()))

  try {
    switch (action) {
      case 'generateIcebreakers': {
        const result = await handleGenerateIcebreakers(payload)
        return ok(result)
      }

      case 'parseProfile': {
        const result = await handleParseProfile(payload)
        return ok(result)
      }

      case 'enhanceMatchReason': {
        const result = await handleEnhanceMatchReason(payload)
        return ok(result)
      }

      default:
        return fail('UNKNOWN_ACTION', `未知 AI action: ${action}`)
    }
  } catch (e) {
    console.error('[ai] unhandled error:', e.message)
    return fail('INTERNAL_ERROR', 'AI 服务暂时不可用')
  }
}
