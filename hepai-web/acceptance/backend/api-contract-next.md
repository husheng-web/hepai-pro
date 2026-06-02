# API 契约（后端接入前收口版）

**版本：** Service 收口阶段  
**Base URL：** `/api/v1`（`VITE_API_BASE_URL`，默认 `http://localhost:3000/api/v1`）  
**统一响应：** `ApiResponse<T>` — `{ success, data, message?, code?, error? }`  
**类型定义：** [`src/types/domain.ts`](../../src/types/domain.ts)  
**前端 Service：** [`src/services/`](../../src/services/)

---

## 1. ID 与字段命名规范

| 实体 | URL/存储 ID 格式 | 示例 | 备注 |
|------|------------------|------|------|
| User | `id` | `u0`, `u1` | 当前用户 `u0` |
| Activity | `id` | `act1` | `currentActivityId` 存 activity id |
| Meetup | `id` | `m1`, `m2` | 路由别名 `1` → `m1`（`normalizeMeetupId`） |
| Contact | `id` | `c_u1_*`, `fig_c4` | 关联字段 `userId` |
| FollowUp | `id` | `fu1` | 关联字段 `contactId`, `userId` |
| MeetingPoint | `id` | `mp1` | 约见 payload 用 `pointId` |
| Memo | `id` | 服务端生成 | 关联 `meetupId`, `contactId` |

**约定：**

- REST path 使用 canonical id（如 `m1`，非别名 `1`）
- Request body 中外键统一 `xxxId`：`peerUserId`, `activityId`, `contactId`, `meetupId`
- Response 实体主键统一 `id`

---

## 2. 环境开关与 Mock Fallback

| 变量 | 默认 | 行为 |
|------|------|------|
| `VITE_MOCK_MODE` | `true` | `true` 时仅走本地 handler，不发 HTTP / CloudBase |
| `VITE_MOCK_FALLBACK` | `true` | `mockMode=false` 时 HTTP/CloudBase 失败是否回退本地 handler |
| `VITE_CLOUDBASE_ENABLED` | `false` | `true` 且 `mockMode=false` 时优先 `wx.cloud.callFunction`（需小程序环境） |
| `VITE_API_BASE_URL` | `localhost:3000/api/v1` | 业务 API（CloudBase 不可用时的 HTTP 回退） |
| `VITE_AI_API_BASE_URL` | 空 | AI 专用后端（8787） |

**Fallback 策略：**

| 操作类型 | 默认 allowMockFallback | 说明 |
|----------|------------------------|------|
| GET 读 | 是（当 `VITE_MOCK_FALLBACK=true`） | 失败时执行本地 handler |
| POST/PATCH/DELETE 写 | 是（当 `VITE_MOCK_FALLBACK=true`） | 同上；auth 登录等显式 `false` |
| 扫码 invalid/expired | 否 | 仅本地 |

---

## 3. 本阶段新增/补齐 HTTP 契约（原纯本地写操作）

### 3.1 进入找人模式 — `startFinding`

| 项 | 值 |
|----|-----|
| 前端方法 | `meetupService.startFinding(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/finding/start` |
| Token | 是 |
| Mock fallback | 是（`VITE_MOCK_FALLBACK=true` 时） |

**Request body：** 无

**Response data：** `Meetup`（`status: finding`）

**Error：** `NOT_FOUND` 约见不存在；`STATE_INVALID` 状态不允许

**前端 dispatch：** `{ type: 'START_FINDING', meetupId }`

**Refresh：** `meetupStatus` → inbox + detail

---

### 3.2 确认已碰面 — `confirmMet`

| 项 | 值 |
|----|-----|
| 前端方法 | `meetupService.confirmMet(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/met` |
| Token | 是 |
| Mock fallback | 是 |

**Request body：** 无

**Response data：** `Meetup`（`status: met`）

**Error：** `NOT_FOUND`；`STATE_INVALID`

**前端 dispatch：** `{ type: 'CONFIRM_MET', meetupId }`（含同 peer 活跃约见取消、contact → MET）

**Refresh：** `memo` → contacts + follow-ups

---

### 3.3 设置开场话题 — `setOpeningTopic`

| 项 | 值 |
|----|-----|
| 前端方法 | `meetupService.setOpeningTopic(meetupId, topic)` |
| Method | `PATCH` |
| Path | `/meetups/{meetupId}/opening-topic` |
| Token | 是 |
| Mock fallback | 是 |

**Request body：**

```json
{ "topic": "可以先从 AI 设计系统聊起…" }
```

**Response data：** `Meetup`（含 `openingTopic`）

**Error：** `NOT_FOUND`；`VALIDATION_ERROR` topic 为空

**前端 dispatch：** `{ type: 'SET_MEETUP_OPENING_TOPIC', meetupId, topic }`

**Refresh：** `meetupStatus`

---

### 3.4 保存商业备忘 — `saveMemo`

| 项 | 值 |
|----|-----|
| 前端方法 | `crmService.saveMemo(meetupId, payload)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/memo` |
| Token | 是 |
| Mock fallback | 是 |

**Request body** (`SaveMemoPayload`)：

```json
{
  "intent": "寻求设计合作",
  "actions": ["发送案例", "约下次深聊"],
  "followUpAt": "2026-06-01",
  "note": "对方对 AI 设计工具很感兴趣"
}
```

**Response data：**

```json
{
  "meetup": { "id": "m1", "status": "met" },
  "contactId": "c_u1_xxx"
}
```

**Error：** `NOT_FOUND`；`VALIDATION_ERROR`

**前端 dispatch：** `{ type: 'SAVE_MEMO', meetupId, payload }`

**Refresh：** `memo` → contacts + follow-ups

---

## 4. CRM 状态与跟进（已有 HTTP，汇总）

### 4.1 联系人状态 — `updateContactStatus`

| Method | Path | Body |
|--------|------|------|
| PATCH | `/crm/contacts/{contactId}/status` | `{ "status": "progressing" }` |

**Mock fallback：** 是

### 4.2 标记推进中 — `markProgressing`

| Method | Path |
|--------|------|
| POST | `/crm/contacts/{contactId}/mark-progressing` |

### 4.3 标记成交 — `markDealClosed`

| Method | Path |
|--------|------|
| POST | `/crm/contacts/{contactId}/mark-deal-closed` |

### 4.4 标记无需跟进 — `markNoNeed`

| Method | Path |
|--------|------|
| POST | `/crm/contacts/{contactId}/mark-no-need` |

### 4.5 跟进任务 — `updateFollowUp`

| Method | Path | Body |
|--------|------|------|
| PATCH | `/crm/follow-ups/{followUpId}` | `{ action, dueAt, status }` |

### 4.6 完成跟进 — `markFollowUpDone`

| Method | Path |
|--------|------|
| POST | `/crm/follow-ups/{followUpId}/done` |

### 4.7 创建跟进 — `createFollowUp`

| Method | Path | Body |
|--------|------|------|
| POST | `/crm/contacts/{contactId}/follow-ups` | `{ action, dueAt }` |

---

## 5. 全 Service 方法 ↔ REST 对照表

### authService

| 方法 | Method | Path | Fallback |
|------|--------|------|----------|
| login | POST | `/auth/wechat-login` | 否（可 dev 本地回退） |
| joinActivity | POST | `/auth/join-activity` | 否 |
| completeOnboarding | POST | `/auth/onboarding` | 否 |
| confirmProfile | POST | `/auth/profile/confirm` | 否 |
| getCurrentUser | GET | `/auth/me` | GET 默认可 |
| updateProfile | PATCH | `/auth/profile` | 写默认可 |
| logout | POST | `/auth/logout` | 否 |
| resetMockSession | — | 仅本地 | — |

### matchService

| 方法 | Method | Path | Fallback |
|------|--------|------|----------|
| getRecommendations | GET | `/matches/recommendations` | 是 |
| getUserDetail | GET | `/matches/users/{userId}` | 是 |
| favoriteUser | POST | `/matches/users/{userId}/favorite` | 否* |
| unfavoriteUser | DELETE | `/matches/users/{userId}/favorite` | 否* |
| exchangeCard | POST | `/matches/users/{userId}/exchange-card` | 否* |
| getIcebreakers | — | AI 后端 / stub | 见 aiService |
| getQuota | GET | `/matches/quota` | 是 |
| canCreateMeetup | — | 本地计算 | — |

\* `allowMockFallback: false`，但 `VITE_MOCK_FALLBACK=true` 时写操作仍可 fallback（request.ts 策略）

### meetupService

| 方法 | Method | Path | Fallback |
|------|--------|------|----------|
| createMeetupCard | POST | `/meetups` | 是 |
| getMeetupInbox | GET | `/meetups/inbox` | 是 |
| getMeetupDetail | GET | `/meetups/{id}` | 是 |
| acceptMeetup | POST | `/meetups/{id}/respond` `{action:accept}` | 是 |
| rejectMeetup | POST | `/meetups/{id}/respond` `{action:reject}` | 是 |
| rescheduleMeetup | POST | `/meetups/{id}/reschedule` | 是 |
| **startFinding** | **POST** | **`/meetups/{id}/finding/start`** | **是** |
| confirmArrived | PATCH | `/meetups/{id}/status` `{status:arrived}` | 是 |
| **confirmMet** | **POST** | **`/meetups/{id}/met`** | **是** |
| markMissed | PATCH | `/meetups/{id}/status` `{status:missed}` | 是 |
| cancelMeetup | PATCH | `/meetups/{id}/status` `{status:cancelled}` | 是 |
| **setOpeningTopic** | **PATCH** | **`/meetups/{id}/opening-topic`** | **是** |
| getRecognitionCode | GET | `/meetups/{id}/recognition-code` | 是 |
| getMeetingPoints | GET | `/meetups/meeting-points` | 是 |

### crmService

| 方法 | Method | Path | Fallback |
|------|--------|------|----------|
| getContacts | GET | `/crm/contacts?tab=` | 是 |
| getContactDetail | GET | `/crm/contacts/{id}` | 是 |
| **saveMemo** | **POST** | **`/meetups/{id}/memo`** | **是** |
| getFollowUps | GET | `/crm/follow-ups` | 是 |
| updateFollowUp | PATCH | `/crm/follow-ups/{id}` | 是 |
| markFollowUpDone | POST | `/crm/follow-ups/{id}/done` | 是 |
| updateContactStatus | PATCH | `/crm/contacts/{id}/status` | 是 |
| markProgressing | POST | `/crm/contacts/{id}/mark-progressing` | 是 |
| markDealClosed | POST | `/crm/contacts/{id}/mark-deal-closed` | 是 |
| markNoNeed | POST | `/crm/contacts/{id}/mark-no-need` | 是 |
| createFollowUp | POST | `/crm/contacts/{id}/follow-ups` | 是 |

### activityService / scanService / notificationService / aiService

见 [`acceptance/phase-5/api-contract.md`](../phase-5/api-contract.md) 第 5.6–5.9 节；AI 见 Phase 8 文档。

**仍仅 Mock（无 HTTP 或 DEV 占位）：**

- `scanService.handleInvalidScan` / `handleExpiredScan`
- `notificationService` 模块内 `subscribed` 变量（HTTP 已预留）
- `aiService.mockParseProfile` 等 dev 别名

---

## 6. HTTP 模式启动同步方案（设计，待 Phase 9 实现）

> 本阶段**不实现**进页 refresh，仅定方案。现有 `createRefreshService` + `HydrateOnBoot` 为部分基础。

### 6.1 App 启动（`mockMode=false` 且有 token）

顺序并行拉取（已有 `hydrateApp()`）：

1. `GET /auth/me`
2. `GET /activities` + `GET /activities/current`
3. `GET /matches/recommendations`
4. `GET /meetups/inbox`（`replaceMeetups: true`）
5. `GET /crm/contacts?tab=all`（`replaceContacts: true`）
6. `GET /crm/follow-ups`（`replaceFollowUps: true`）
7. `GET /matches/quota`

**localStorage 为空：**

- 无 token → 停留 `/login`，不 hydrate
- 有 token 无本地 state → 完全依赖上述 hydrate 填充 store，再 `saveState`

**token 过期（401）：**

- `httpClient` 抛错 → `hydrateApp` catch → `clearAuthToken()` + 可选 toast
- 跳转 `/login`，保留或清空 `hepai-app-state-v1`（建议清空 auth 相关字段）

### 6.2 Home 进入时

| 刷新项 | API | 原因 |
|--------|-----|------|
| 推荐列表 | `GET /matches/recommendations` | 首页卡片 |
| 待办约见 | `GET /meetups/inbox` | 任务区 |
| 跟进摘要 | `GET /crm/follow-ups` | 待跟进任务 |
| 配额 | `GET /matches/quota` | 发卡额度 |

触发：`usePageRefresh('home')` 或 Tab 聚焦时 debounce 调用 `refreshService.trigger('home')`（待新增 trigger）。

### 6.3 Inbox 进入时

- `GET /meetups/inbox`（`replaceMeetups: false`，merge）
- 可选：当前 tab 过滤仍在前端 selector

### 6.4 CRM 进入时

- `GET /crm/contacts?tab={currentTab}`
- `GET /crm/follow-ups`

### 6.5 避免首页空白

1. **冷启动：** Login 成功 → `hydrateApp()` → 再 `navigate('/home')`
2. **Skeleton：** hydrate 完成前显示 loading，不渲染空列表
3. **Seed 兜底：** 仅 dev 且 `mockFallback=true` 时允许；生产应显示错误态
4. **mockMode=true：** 继续用 localStorage + seed，现状不变

### 6.6 建议实现清单（Phase 9）

- [ ] `useRouteRefresh` hook（path → refresh kind）
- [ ] Login / ProfileConfirm 成功后统一 `hydrateApp`
- [ ] 401 全局 interceptor（`httpClient`）
- [ ] Home / Inbox / CRM mount 时 `triggerRefresh`

---

## 7. 变更记录

| 日期 | 说明 |
|------|------|
| Service 收口 | 补齐 startFinding / confirmMet / setOpeningTopic / saveMemo HTTP；类型迁至 domain.ts；scan 路由统一 m1 |
