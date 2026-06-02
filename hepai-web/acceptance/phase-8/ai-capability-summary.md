# Phase 8 AI 能力总验收摘要（8D）

**日期：** 2026-05-25  
**范围：** Phase 8A 破冰话题 · 8B 画像解析 · 8C 匹配理由 · 8D 清理与文档  
**结论：** **通过**

---

## 1. AI 能力清单

| ID | 能力 | 前端入口 | AI 后端路径 | 手动触发 |
|----|------|----------|-------------|----------|
| 8A | 破冰话题 | 名片详情「生成破冰话题」 | `POST /api/ai/icebreakers` | 是 |
| 8B | 画像解析 | 入驻「AI 解析画像」 | `POST /api/ai/parse-profile` | 是 |
| 8C | 匹配理由增强 | 匹配页 / 名片「AI 优化理由」 | `POST /api/ai/match-reason` | 是 |

**不自动批量调用**；无 Key / 失败时均有本地或后端 fallback，页面不白屏。

---

## 2. 能力 → 页面映射

| 能力 | 页面路由 | 说明 |
|------|----------|------|
| 8A | `/card/:id` | 破冰区块；可跳转 `/icebreaker/:id` |
| 8B | `/onboarding` → `/onboarding/confirm` | 文本解析 → 确认写入 `profileDraft` / `currentUser` |
| 8C | `/match`、`/card/:id` | 共享 `aiMatchReasons[userId]`，刷新保留 |

---

## 3. 接口路径与输入输出

### 8A `POST /api/ai/icebreakers`

| 项 | 内容 |
|----|------|
| 输入 | `currentUser`, `targetUser`, `activityContext`, `matchReason` |
| 输出 | `{ icebreakers[3], tone, riskNote }` + `fallback` |
| 校验失败 | 200 + fallback 模板 |
| 超时 | 15s（backend `LLM_TIMEOUT_MS`） |

### 8B `POST /api/ai/parse-profile`

| 项 | 内容 |
|----|------|
| 输入 | `text`（min 1）, `activityContext` |
| 输出 | `name, title, company, industry, supplyTags, demandTags, summary, confidence, needManualReview` + `fallback` |
| 空 text | **400** `{ success: false, error: 'text 不能为空' }` |
| LLM 失败 | 200 + `FALLBACK_PROFILE` |

### 8C `POST /api/ai/match-reason`

| 项 | 内容 |
|----|------|
| 输入 | `currentUser`, `targetUser`（含 `industry`）, `activityContext` |
| 输出 | `matchScore, reason, commonTopics, suggestedAction` + `fallback` |
| 校验失败 | 200 + `FALLBACK_MATCH_REASON` |
| 持久化 | 前端 `aiMatchReasons` → localStorage |

---

## 4. Fallback 策略

```mermaid
flowchart LR
  UI[页面按钮] --> aiService
  aiService -->|VITE_AI_API_BASE_URL| Backend8787[backend :8787]
  aiService -->|无 URL / 网络失败| LocalFB[LOCAL_*_FALLBACK]
  Backend8787 -->|无 Key / 超时 / 非 JSON| ServerFB[FALLBACK_* 常量]
  LocalFB --> Store[可选写 store]
  ServerFB --> aiService
```

| 层级 | 8A | 8B | 8C |
|------|----|----|-----|
| Backend | `FALLBACK_ICEBREAKERS` | `FALLBACK_PROFILE` | `FALLBACK_MATCH_REASON` |
| Frontend | `LOCAL_FALLBACK` + mock 话题 | `LOCAL_PROFILE_FALLBACK` | `LOCAL_MATCH_REASON_FALLBACK` |
| UI | toast + 仍展示内容 | toast + 写入 fallback draft | toast + 保留 mock reason |

---

## 5. 环境变量

| 变量 | 位置 | 说明 |
|------|------|------|
| `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `PORT` | `backend/.env` | **仅后端**；已 gitignore |
| `VITE_AI_API_BASE_URL` | `.env.local` / `.env.example` | 例：`http://localhost:8787/api` |
| `VITE_MOCK_MODE`, `VITE_API_BASE_URL` | 前端 | 业务 stub `:3000`，与 AI 分离 |

**前端代码中无真实 API Key**（已 grep 检查 `src/`）。

**Gitignore：** 根目录 `.gitignore` 含 `backend/.env`；`backend/.gitignore` 含 `.env`。

---

## 6. 启动方式

```bash
# 终端 1 — AI（必须配置 backend/.env 才有真实 LLM）
cd hepai-web
npm run ai:dev

# 终端 2 — 前端
npm run dev

# HTTP 全栈演示（可选，业务 API :3000）
npm run server:dev
```

---

## 7. 验收路径

### 8A 破冰

1. `/card/u1` →「生成破冰话题」→ 3 条展示  
2. 停 `ai:dev` 或清空 Key → fallback toast，仍有 3 条  

### 8B 画像

1. 登录 → `/onboarding` → 输入介绍 →「AI 解析画像」→ 确认页 → 首页  
2. 无 backend → fallback 仍可走完  

### 8C 匹配理由

1. `/match` →「AI 优化理由」→ reason + tags + action  
2. 刷新 → 数据保留 → `/card/:id` 同内容  
3. 名片页「生成破冰话题」仍可用（8A 回归）  

### 主流程

登录 → 入驻 → 首页 → 匹配 → 名片 → 发约见 → 收件箱 → CRM（与 Phase 6 一致）

---

## 8. aiService 调用风格（统一性）

| 方法 | :8787 条件 | Timeout | Fallback 常量 | 写 Store |
|------|------------|---------|-----------------|----------|
| `getIcebreakers` | `preferAiBackend && aiApiBaseUrl` | 15s | `LOCAL_FALLBACK` | 否（页内 state） |
| `parseProfile` | 有 `aiApiBaseUrl` | 15s | `LOCAL_PROFILE_FALLBACK` | 入驻页 `SET_PROFILE_DRAFT` |
| `enhanceMatchReason` | 有 `aiApiBaseUrl` | 15s | `LOCAL_MATCH_REASON_FALLBACK` | `SET_AI_MATCH_REASON` |

无 URL 时：`getIcebreakers` 本地 mock；`parseProfile` 仅 fetch（无 URL 即 fallback）；`enhanceMatchReason` 走 `mockAdapter`（audit 保留 `/ai/match-reason` 路径）。

---

## 9. Stub Server (:3000) 说明

| 路径 | 角色 |
|------|------|
| `/ai/icebreakers` | HTTP 模式旧契约 `{ userId }`；**非** 8787 主路径 |
| `/ai/profile/parse` | 旧上传解析 mock |
| `/ai/match-reason` | **8D 已对齐 8C 响应体**（`commonTopics`, `suggestedAction`）；接受完整 body 或 `{ userId }` |

**演示 AI 能力请使用 `:8787`**；`:3000` 仅在 `VITE_MOCK_MODE=false` 且走 `mockAdapter` HTTP 时参与。

---

## 10. Phase 8D 修复项

| 项 | 处理 |
|----|------|
| stub `match-reason` 契约 | `server/utils/state.ts` + `routes/ai.ts` 对齐 8C 响应 |
| 名片 hero 写死职级/公司/标签 | `CardDetail` 改用 `user.title/company/industry/supply/demand` |
| 文档 | 本文档 + `.env.example` 注释 |

---

## 11. 自动化验收（8D）

| 命令 | 结果 |
|------|------|
| `npm run build`（frontend） | 通过 |
| `npm run build`（backend） | 通过 |
| `npm run audit:phase-5` | 通过 |

---

## 12. 当前遗留问题

- `getIcebreakers` 需显式 `preferAiBackend: true` 才走 8787（设计如此，避免误调）  
- 名片详情部分展示名仍为 demo 映射（`Alice Chen` → `张伟`）  
- HTTP 模式 stub 的 icebreakers / parse-profile 与 8787 请求体不完全一致（仅 match-reason 已对齐）  
- 匹配排序算法未使用 AI `matchScore`  

---

## 13. 下一步建议

- 生产环境配置 reverse proxy 将 `/api/ai/*` 转发至 AI 服务  
- 统一 HTTP stub 三接口契约（可选）  
- 监控 LLM 延迟与 fallback 比例  
