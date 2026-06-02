# Phase 8C AI 匹配理由增强报告

**日期：** 2026-05-25  
**阶段：** Phase 8C — 匹配页 / 名片详情页 AI 推荐理由  
**结论：** **通过**

---

## 1. 已完成内容

| 模块 | 说明 |
|------|------|
| **AI Backend** | `POST /api/ai/match-reason` — 双方画像 + 活动场景 → LLM JSON |
| **Prompt** | `matchReasonPrompt.ts` — 50–90 字 reason、2–4 commonTopics、诚实语气 |
| **llmService** | `generateMatchReason` — 共用 `callOpenAiCompatibleJson`，失败 `FALLBACK_MATCH_REASON` |
| **aiService** | `enhanceMatchReason(userId)` → `:8787` + `SET_AI_MATCH_REASON` + 本地 fallback |
| **Store** | `aiMatchReasons` 按 userId 持久化（localStorage） |
| **Match** | 「AI 优化理由」按钮、loading、topics / suggestedAction 展示 |
| **CardDetail** | 读 store 展示增强理由，可重新生成；不影响 8A 破冰 |

---

## 2. 新增 / 修改文件

### 新增

| 路径 |
|------|
| `backend/src/prompts/matchReasonPrompt.ts` |
| `acceptance/phase-8/match-reason-report.md` |

### 修改

| 路径 |
|------|
| `backend/src/schemas/aiSchemas.ts` |
| `backend/src/services/llmService.ts` |
| `backend/src/routes/ai.ts` |
| `src/services/aiService.ts` |
| `src/store/appTypes.ts` |
| `src/store/appReducer.ts` |
| `src/store/initialState.ts` |
| `src/store/persistence.ts` |
| `src/store/selectors.ts` |
| `src/pages/Match/index.tsx` |
| `src/pages/Match/Match.module.css` |
| `src/pages/CardDetail/index.tsx` |
| `src/pages/CardDetail/CardDetail.module.css` |

---

## 3. 后端接口

**`POST /api/ai/match-reason`**

- 请求：`currentUser` / `targetUser`（含 `industry`）+ `activityContext`
- 成功：`200` + `{ success, data: { matchScore, reason, commonTopics, suggestedAction }, fallback }`
- 校验失败 / LLM 失败：`200` + `fallback: true` + `FALLBACK_MATCH_REASON`
- 不影响 `/icebreakers`、`/parse-profile`

---

## 4. 前端方法

- `enhanceMatchReason(userId)`：构建 payload → 请求 AI backend → `dispatch SET_AI_MATCH_REASON`
- 无 `VITE_AI_API_BASE_URL` 时走 `mockAdapter`（保留 `/ai/match-reason` stub 路径供 audit）
- 返回 `MatchReasonResult`：`matchScore, reason, commonTopics, suggestedAction, fallback`

---

## 5. Store

```typescript
aiMatchReasons: {
  [userId]: {
    matchScore, reason, commonTopics, suggestedAction, fallback, updatedAt
  }
}
```

- Action：`SET_AI_MATCH_REASON`
- Selectors：`getAiMatchReason`、`getDisplayMatchReason`、`getDisplayMatchScore`
- 不修改 `users[].reason` mock 源数据；刷新后 localStorage 保留

---

## 6. Fallback

| 层级 | 行为 |
|------|------|
| Backend 无 Key / 超时 / 非 JSON | `FALLBACK_MATCH_REASON` + `fallback: true` |
| 前端网络失败 | `LOCAL_MATCH_REASON_FALLBACK` 写入 store |
| UI | toast「AI 暂时不可用，已使用基础推荐理由。」；保留原 mock 文案展示路径 |

---

## 7. 如何测试

```bash
cd hepai-web
npm run ai:dev   # :8787
npm run dev
```

1. `/match` → 点击「AI 优化理由」→ 查看 reason / 标签 / 行动建议  
2. 刷新页面 → 理由仍显示  
3. 进入 `/card/:id` → 应显示同一套增强理由  
4. 名片页再次「AI 优化推荐理由」  
5. 「生成破冰话题」仍可用（8A）  
6. 入驻「AI 解析画像」仍可用（8B）  
7. 停 AI backend 或清空 Key → fallback 可走完  

```bash
curl -s -X POST http://localhost:8787/api/ai/match-reason \
  -H "Content-Type: application/json" \
  -d @- <<'EOF'
{"currentUser":{"name":"用户","title":"产品","company":"","industry":"AI","supplyTags":["设计"],"demandTags":["开发"]},"targetUser":{"name":"陈磊","title":"VP","company":"云途","industry":"SaaS","supplyTags":["渠道"],"demandTags":["产品"]},"activityContext":{"name":"IXDC","scene":"商务社交"}}
EOF
```

---

## 8. 自动化

| 命令 | 结果 |
|------|------|
| `npm run build`（frontend） | 通过 |
| `npm run build`（backend） | 通过 |
| `npm run audit:phase-5` | 通过 |

---

## 9. 对 8A / 8B 影响

| 阶段 | 影响 |
|------|------|
| **8A 破冰** | 无改动 `getIcebreakers` / CardDetail 破冰区块 |
| **8B 画像** | 无改动 `parseProfile` / 入驻流程 |

---

## 10. 遗留问题

- HTTP 模式 stub `:3000` 的 `match-reason` 仍为旧契约（`userId` only）；真实 AI 走 `:8787`
- 匹配算法与 `recommendations` 排序未变；`matchScore` 仅展示层可被 AI 覆盖

---

## 11. 下一步建议

- stub server 对齐 8C 请求体（可选）
- 名片详情 hero 区职级/公司仍部分硬编码，可与 User 字段进一步统一
