# Phase 8B AI 画像解析接入报告

**日期：** 2026-05-25  
**阶段：** Phase 8B — 入驻页 AI 画像解析 + 确认页可编辑闭环  
**结论：** **通过**（`npm run build`、backend `tsc`、`audit:phase-5` 通过；`audit:phase-4` 仅因仓库内既有 miniprogram 变更未通过，与 8B 无关）

---

## 1. 已实现内容

| 模块 | 说明 |
|------|------|
| **AI Backend** | `POST /api/ai/parse-profile` — text + activityContext，LLM 失败返回 `FALLBACK_PROFILE` + `fallback: true` |
| **Schema / Prompt** | `parseProfileRequestSchema`、`parseProfileDataSchema`、`profilePrompt.ts` |
| **llmService** | 共用 `callOpenAiCompatibleJson`；`generateProfileParse`；8A `generateIcebreakers` 行为不变 |
| **aiService** | `parseProfile()` → `VITE_AI_API_BASE_URL/ai/parse-profile`；`LOCAL_PROFILE_FALLBACK`；保留 `mockParseProfile` stub 路径 |
| **Store** | `profileDraft`、`SET_PROFILE_DRAFT`、`CONFIRM_PROFILE` 合并写入 `currentUser` + `onboardingDone` |
| **Onboarding** | textarea +「AI 解析画像」+ loading/toast/导航；保留手动「生成商务画像」 |
| **ProfileConfirm** | 读 `profileDraft` 或 `currentUser`；可编辑表单；确认后 `hydrateApp` + `/home` |

---

## 2. 架构与数据流

```
入驻页输入 text
  → parseProfile → POST :8787/api/ai/parse-profile
  → SET_PROFILE_DRAFT → /onboarding/confirm
  → 用户编辑 → confirmProfile(payload) → CONFIRM_PROFILE
  → currentUser 更新 + profileDraft 清空 + onboardingDone
```

**双路径：**

| 路径 | 入驻操作 | 确认页数据来源 |
|------|----------|----------------|
| AI | 「AI 解析画像」 | `profileDraft` |
| 手动 | 标签/职级 +「生成商务画像」 | `currentUser`（`completeOnboarding` 已写入 supply/demand/title） |

---

## 3. 新增 / 修改文件

### 新增

| 路径 |
|------|
| `backend/src/prompts/profilePrompt.ts` |
| `acceptance/phase-8/profile-parse-report.md` |

### 修改

| 路径 |
|------|
| `backend/src/schemas/aiSchemas.ts` |
| `backend/src/services/llmService.ts` |
| `backend/src/routes/ai.ts` |
| `src/services/aiService.ts` |
| `src/services/authService.ts` |
| `src/hooks/useAppActions.ts` |
| `src/store/appTypes.ts` |
| `src/store/appReducer.ts` |
| `src/store/initialState.ts` |
| `src/store/persistence.ts` |
| `src/data/mock.ts` |
| `src/pages/Onboarding/index.tsx` |
| `src/pages/Onboarding/Onboarding.module.css` |
| `src/pages/ProfileConfirm/index.tsx` |
| `src/pages/ProfileConfirm/ProfileConfirm.module.css` |

**未改动：** `server/` stub、`miniprogram/`、8A `getIcebreakers` 对外行为。

---

## 4. API 契约

**请求** `POST /api/ai/parse-profile`

```json
{
  "text": "我是某 SaaS 创始人…",
  "activityContext": { "name": "和拍 Pro 峰会", "scene": "线下会议社交" }
}
```

**成功** `200`

```json
{
  "success": true,
  "data": {
    "name": "",
    "title": "…",
    "company": "",
    "industry": "…",
    "supplyTags": ["…"],
    "demandTags": ["…"],
    "summary": "…",
    "confidence": 0.85,
    "needManualReview": false
  },
  "fallback": false
}
```

**text 为空** → `400` `{ "success": false, "error": "text 不能为空" }`  
**LLM 失败** → `200` + `fallback: true` + `FALLBACK_PROFILE` 数据

---

## 5. 启动与自测

```bash
# 终端 1 — AI backend
cd hepai-web && npm run ai:dev

# 终端 2 — 前端
cd hepai-web && npm run dev

# HTTP 全栈（可选）
npm run server:dev
```

### 自测清单

| # | 步骤 | 预期 |
|---|------|------|
| 1 | 登录 → 入驻 → 输入介绍 → AI 解析 | 进入确认页，字段可编辑 |
| 2 | 确认画像 | 首页，`currentUser` 含 industry/summary/supply/demand |
| 3 | 停 AI backend 或无 Key 再解析 | fallback toast，仍可走完 |
| 4 | 手动路径：标签 +「生成商务画像」 | 确认页显示 `currentUser` 数据 |
| 5 | `/card/u1` 生成破冰话题 | 8A 行为不变 |

### curl 示例

```bash
curl -s -X POST http://localhost:8787/api/ai/parse-profile \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"产品总监，做AI SaaS，找投资\",\"activityContext\":{\"name\":\"峰会\",\"scene\":\"线下会议社交\"}}"
```

---

## 6. 自动化验收

| 命令 | 结果 |
|------|------|
| `npm run build`（frontend） | 通过 |
| `npm run build`（backend） | 通过 |
| `npm run audit:phase-5` | 通过（含 `/ai/profile/parse` stub 路径保留） |
| `npm run audit:phase-4` | 失败：miniprogram 历史变更，非 8B 引入 |

---

## 7. 环境变量

| 变量 | 位置 | 用途 |
|------|------|------|
| `VITE_AI_API_BASE_URL` | 前端 `.env.local` | 指向 `http://localhost:8787/api` |
| `LLM_API_KEY` 等 | `backend/.env` | LLM 调用，不进前端 |

---

## 8. 风险与缓解（已实现）

| 风险 | 缓解 |
|------|------|
| 破坏 8A 破冰 | `getIcebreakers` 未改；仅共用 `callOpenAiCompatibleJson` |
| AI 路径未 completeOnboarding | `CONFIRM_PROFILE` 设置 `onboardingDone: true` |
| HTTP confirm 不同步 | 保留 `hydrateApp()` |
| audit:phase-5 | 保留 `mockParseProfile` 的 `http.path: /ai/profile/parse` |
| 旧 localStorage 无 profileDraft | `loadState` 补 `profileDraft: null` |

---

## 9. 前端类型摘要

- `ProfileParseResult` / `ProfileDraft` / `ProfileConfirmPayload`
- `parseProfile`、`setProfileDraft`、`confirmProfile(payload)` 经 `useAppActions` 暴露

---

## 10. 已知限制

- 入驻页「上传简历」仍为 UI 占位，未接文件解析
- AI 解析与手动标签流程独立，未自动合并手动选择的职级/标签
- `audit:phase-4` 对 miniprogram 目录的 git 变更敏感，需单独处理或还原后再跑

---

## 11. 结论

Phase 8B 已完成计划内全部开发项：AI 画像解析后端、前端服务与 Store、入驻/确认页 UI，以及与 Phase 8A 并存的破冰话题能力。可在配置 `VITE_AI_API_BASE_URL` 与 `backend/.env` 后按 §5 做端到端演示。

---

## 12. 后续建议（非本阶段范围）

- 简历/BP 上传与 OCR 解析
- 确认页「重新上传」接回入驻 AI 区块
- stub server 同步 profile 字段（HTTP 模式持久化）
