# Phase 8A 真实 AI 破冰话题最小闭环报告

**日期：** 2026-05-27  
**阶段：** Phase 8A — 名片详情页 AI 破冰话题  
**结论：** **通过**

---

## 1. 已实现内容

| 模块 | 说明 |
|------|------|
| **AI Backend** | 新建 [`backend/`](../backend/) — Express + TypeScript + zod + dotenv + cors，端口 8787 |
| **LLM Service** | OpenAI 兼容 API，15s timeout，失败返回模板 fallback |
| **API** | `POST /api/ai/icebreakers` — 请求/响应符合 spec |
| **前端 aiService** | `getIcebreakers(userId, { preferAiBackend: true })` 调用 AI backend + 本地 fallback |
| **CardDetail** | 「生成破冰话题」按钮、loading、3 条展示、复制、fallback 提示 |
| **静态入口** | 保留「查看破冰助手」→ `/icebreaker/:id` |

---

## 2. 架构

```
CardDetail 点击生成
  → aiService.getIcebreakers(id, { preferAiBackend: true })
  → POST http://localhost:8787/api/ai/icebreakers
  → llmService（有 Key 则调 LLM，否则模板 fallback）
  → 前端展示；网络失败时用 LOCAL_FALLBACK
```

**与 stub server 分离：**

- `server/` (:3000) — 业务 stub + SQLite，不变
- `backend/` (:8787) — 仅 AI，Key 仅存 `backend/.env`

**环境变量：**

- 前端：`VITE_AI_API_BASE_URL=http://localhost:8787/api`（无 Key）
- 后端：`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `PORT`

---

## 3. 新增 / 修改文件

### 新增

| 路径 |
|------|
| `acceptance/phase-7/route-evaluation.md` |
| `acceptance/phase-8/ai-icebreaker-report.md` |
| `backend/package.json` |
| `backend/tsconfig.json` |
| `backend/.env.example` |
| `backend/.gitignore` |
| `backend/src/index.ts` |
| `backend/src/routes/ai.ts` |
| `backend/src/services/llmService.ts` |
| `backend/src/prompts/icebreakerPrompt.ts` |
| `backend/src/schemas/aiSchemas.ts` |

### 修改

| 路径 |
|------|
| `src/services/aiService.ts` |
| `src/services/config.ts` |
| `src/services/matchService.ts` |
| `src/vite-env.d.ts` |
| `src/pages/CardDetail/index.tsx` |
| `src/pages/CardDetail/CardDetail.module.css` |
| `.env.example` |
| `.gitignore` |
| `package.json` |

---

## 4. 启动方式

### 后端（AI）

```bash
cd hepai-web
npm install --prefix backend
Copy-Item backend/.env.example backend/.env   # 填入 LLM Key
npm run ai:dev
```

### 前端

```bash
# 默认 mock 主流程
npm run dev

# 启用 AI backend 联调（.env.local 示例）
# VITE_AI_API_BASE_URL=http://localhost:8787/api
npm run dev

# 或前后端一起
npm run dev:ai-all
```

---

## 5. 需要手动填写的 .env

**`backend/.env`（不要提交 Git）：**

```env
LLM_PROVIDER=openai
LLM_API_KEY=sk-your-key-here
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
PORT=8787
```

**`hepai-web/.env.local`（可选，不要提交）：**

```env
VITE_AI_API_BASE_URL=http://localhost:8787/api
```

未配置 Key 时 backend 仍返回 fallback，前端可正常演示。

---

## 6. 测试 AI 破冰话题

1. 启动 `npm run ai:dev` 与 `npm run dev`
2. 在 `.env.local` 设置 `VITE_AI_API_BASE_URL=http://localhost:8787/api`
3. 登录 → 匹配 → 进入名片详情 `/card/u1`
4. 点击「生成破冰话题」
5. **有 Key：** 返回 3 条 LLM 生成话题，`fallback: false`
6. **无 Key / 错误 Key：** 返回模板话题 + 提示「AI 暂时不可用…」

**API 直测：**

```bash
curl -X POST http://localhost:8787/api/ai/icebreakers \
  -H "Content-Type: application/json" \
  -d '{"currentUser":{"name":"李明","title":"产品经理","company":"和拍","supplyTags":["产品"],"demandTags":["客户"]},"targetUser":{"name":"林微雨","title":"总监","company":"星汉","supplyTags":["设计"],"demandTags":["投资"]},"activityContext":{"name":"IXDC","scene":"线下会议"},"matchReason":"互补"}'
```

---

## 7. Fallback 机制

| 层级 | 触发 | 行为 |
|------|------|------|
| **Backend LLM** | 无 Key / timeout / 解析失败 | HTTP 200 + `fallback: true` + 模板 3 条 |
| **Backend 路由** | 异常 / 校验失败 | 同上 |
| **Frontend fetch** | 网络错误 / 非 200 / 格式无效 | `LOCAL_FALLBACK` + toast |
| **默认 mock** | 未点生成 / MeetupDetail 自动加载 | 本地 `ICEBREAKERS` mock，不调 backend |

主流程（登录→匹配→约见→CRM）**不受影响**；MeetupDetail 仍用 mock topics。

---

## 8. 验收结果

| 项 | 结果 |
|----|------|
| `npm run build` | 通过 |
| `npm run audit:phase-5` | 通过 |
| `npm run audit:phase-4` | 通过 |
| `backend` build | 通过 |
| `POST /api/ai/icebreakers`（无 Key） | fallback 200 |
| 前端无 API Key | 已 grep 确认 |
| `backend/.env` gitignore | 是 |

---

## 9. 遗留问题

1. MeetupDetail / Icebreaker 页仍为 mock，未接真实 AI（scope 外）
2. `LLM_PROVIDER` 目前仅 `openai` / `openai-compatible`
3. 未做 AI 请求 rate limit / 缓存
4. CardDetail 部分展示字段仍为 Figma 静态文案（Phase 4 既有）

---

## 10. 下一步建议

1. **Phase 8B** — 画像解析 `mockParseProfile` 接真实 LLM
2. **Phase 8C** — 匹配理由增强 `enhanceMatchReason`
3. **Phase 7B** — H5 微信 OAuth 评估（非本阶段）
4. 生产部署：backend 独立容器 + 环境变量注入
