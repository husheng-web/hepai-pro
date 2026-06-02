# Phase 5.0 API 契约文档

Generated: 2026-05-27  
Status: **设计稿** — Phase 5.0 仅文档，不接入真实后端  
Base path: `/api/v1`  
前端 service 层：[`src/services/`](../../src/services/)

---

## 1. 概述与约定

### 1.1 通用约定

| 项 | 约定 |
|----|------|
| API 前缀 | `/api/v1`（与 [`request.ts`](../../src/services/request.ts) 中 `baseURL` 一致） |
| Content-Type | `application/json; charset=utf-8` |
| 字符编码 | UTF-8 |
| 时间格式 | ISO 8601，如 `2026-05-27T10:00:00+08:00` |
| ID 格式 | 字符串，如 `u1`、`meetup-3`、`contact-5` |
| 分页（预留） | `?page=1&limit=20`，响应 `{ items: T[], total, page, limit }` |

### 1.2 认证

除以下接口外，均需在 Header 携带：

```
Authorization: Bearer <access_token>
```

**无需 token 的接口：**

- `POST /auth/wechat-login`
- `POST /scan/decode`（扫码解析，可选匿名）

### 1.3 与前端 Store 边界

Phase 4 已通过 [`useAppActions`](../../src/hooks/useAppActions.ts) 统一写操作。Phase 5.1+ 接入真实 API 时：

1. service 方法发起 HTTP 请求
2. 解析 `ApiResponse<T>`
3. **成功时**仍 `dispatch` 现有 `AppAction`（不重构 `appReducer`）
4. 页面层 **不**直接 fetch，继续调用 `useAppActions`

### 1.4 实体类型引用

| 实体 | 前端定义 |
|------|----------|
| User | [`src/data/mock.ts`](../../src/data/mock.ts) `User` |
| Meetup | `Meetup` |
| Contact | `Contact` |
| FollowUp | `FollowUp` |
| MeetingPoint | `MeetingPoint` |
| Activity | [`src/store/appTypes.ts`](../../src/store/appTypes.ts) `Activity` |
| AuthState | `AuthState` |
| Payload | `OnboardingPayload`, `ProfileUpdatePayload`, `CreateMeetupPayload`, `ReschedulePayload`, `SaveMemoPayload`, `FollowUpPayload` |

### 1.5 状态枚举

| 域 | 枚举 | 定义 |
|----|------|------|
| Meetup | `pending \| accepted \| rejected \| rescheduled \| finding \| met \| missed \| cancelled \| expired` | [`constants/status.ts`](../../src/constants/status.ts) |
| Contact | `unknown \| favorited \| meetup_sent \| ... \| deal_closed \| no_need` | 同上 |
| FollowUp | `todo \| done \| postponed \| progressing \| closed` | 同上 |
| CRM Tab | `all \| pending \| progress \| closed \| none` | `CRM_TAB` |

---

## 2. 统一响应格式 `ApiResponse<T>`

### 2.1 目标格式（Phase 5.1 同步 TS 类型）

```json
{
  "success": true,
  "data": {},
  "message": "操作成功",
  "code": ""
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| success | boolean | 是 | 业务是否成功 |
| data | T \| null | 是 | 成功时为业务实体；失败时通常为 `null`；读操作 fallback 时可为 seed 数据 |
| message | string | 否 | 人类可读提示，供 Toast 展示 |
| code | string | 否 | 机器可读错误码；成功时为空或 `OK` |
| error | string | 否 | **Phase 4 兼容字段**，与 `message` 同义；Phase 5.1 起逐步弃用 |

### 2.2 成功示例

```json
{
  "success": true,
  "data": {
    "id": "u1",
    "name": "林微雨",
    "company": "星汉智能",
    "title": "资深产品设计总监",
    "matchScore": 96
  },
  "message": "",
  "code": "OK"
}
```

### 2.3 失败示例

```json
{
  "success": false,
  "data": null,
  "message": "约见不存在",
  "code": "NOT_FOUND",
  "error": "约见不存在"
}
```

### 2.4 HTTP 状态码与 error code 映射

| HTTP | code | 场景 | 前端处理 |
|------|------|------|----------|
| 200 | `OK` | 成功 | 正常解析 data |
| 400 | `VALIDATION_ERROR` | 参数校验失败 | Toast `message` |
| 401 | `AUTH_UNAUTHORIZED` | 未登录 / token 失效 | 清 token → `/login` |
| 403 | `AUTH_FORBIDDEN` | 无权限 | Toast |
| 404 | `NOT_FOUND` | 资源不存在 | Toast；读操作可 fallback |
| 409 | `CONFLICT` | 重复约见、状态冲突 | Toast `message` |
| 422 | `STATE_INVALID` | 状态机不允许的操作 | Toast（对应 reducer validate） |
| 429 | `QUOTA_EXCEEDED` | 约见配额用尽 | 跳转 QuotaLimit |
| 500 | `INTERNAL_ERROR` | 服务端错误 | Toast；dev 读操作可 fallback |
| 503 | `SERVICE_UNAVAILABLE` | 服务不可用 | Toast；dev 读操作可 fallback |

### 2.5 与 Phase 4 前端 helper 对齐

| Helper | 用途 | 文件 |
|--------|------|------|
| `ok(data, message?)` | 构造成功响应 | `request.ts` |
| `fail(data, error, message?)` | 构造失败响应 | `request.ts` |
| `fallbackResponse(value, error?)` | 读失败回退 seed | `request.ts` |

---

## 3. 环境变量方案

> Phase 5.0 **不落地**，仅设计。当前 [`request.ts`](../../src/services/request.ts) 仍硬编码 `mockMode = true`。

### 3.1 变量定义

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_MOCK_MODE` | `true` | `true` → mockAdapter；`false` → HTTP fetch |
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | 真实 API 根路径 |
| `VITE_MOCK_FALLBACK` | `true` | 仅 dev：HTTP 失败时读操作回退 mockAdapter |

### 3.2 `.env.example`（Phase 5.1 新建）

```env
# Mock mode (default: true — no real HTTP)
VITE_MOCK_MODE=true

# Real API base URL (used when VITE_MOCK_MODE=false)
VITE_API_BASE_URL=http://localhost:3000/api/v1

# Dev-only: fallback to mock on HTTP failure for read operations
VITE_MOCK_FALLBACK=true
```

### 3.3 Phase 5.1 读取方式（伪代码）

```ts
// request.ts — Phase 5.1 实施，Phase 5.0 不修改源码
const mockMode = import.meta.env.VITE_MOCK_MODE !== 'false'
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
const mockFallback =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_FALLBACK !== 'false'
```

**行为保证：**

- 未设置 env 时等价于 Phase 4：`mockMode=true`，零 fetch
- 生产构建默认 `VITE_MOCK_MODE=true`，直到显式切换

---

## 4. `request.ts` HTTP 分支设计

> Phase 5.0 **不实施**，以下为 Phase 5.1 实现蓝图。

### 4.1 调用流程

```mermaid
flowchart TD
  call[serviceMethod] --> adapter{mockMode?}
  adapter -->|true| mockAdapter[mockAdapter handler + delay]
  adapter -->|false| http[fetch baseURL + path]
  http --> ok{response.ok?}
  ok -->|yes| parse[parse ApiResponse JSON]
  ok -->|no| errHandle[map status to code/message]
  errHandle --> fallback{DEV and mockFallback and isRead?}
  fallback -->|yes| mockAdapter
  fallback -->|no| fail[return fail with error]
  mockAdapter --> dispatch[dispatch existing AppAction]
  parse --> dispatch
```

### 4.2 新增 `httpRequest`（Phase 5.1）

```ts
type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

interface HttpRequestOptions extends RequestOptions {
  method: HttpMethod
  path: string
  body?: unknown
  token?: boolean // default true
}

async function httpRequest<T>(
  options: HttpRequestOptions,
): Promise<ApiResponse<T>> {
  const { method, path, body, token = true, fallback } = options
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) {
    const accessToken = getStoredToken() // Phase 5.1 auth 模块
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  }

  try {
    const res = await fetch(`${baseURL}${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
    })

    const json = (await res.json()) as ApiResponse<T>

    if (!res.ok || !json.success) {
      if (res.status === 401) {
        clearStoredToken()
        window.location.href = '/login'
      }
      if (mockFallback && fallback !== undefined && method === 'GET') {
        return fallbackResponse(fallback as T, json.message ?? json.error)
      }
      return fail(null as T, json.message ?? json.error ?? '请求失败', json.code)
    }

    return json
  } catch (e) {
    const msg = e instanceof Error ? e.message : '网络错误'
    if (mockFallback && fallback !== undefined && method === 'GET') {
      return fallbackResponse(fallback as T, msg)
    }
    return fail(null as T, msg)
  }
}
```

### 4.3 与现有 `mockAdapter` 共存

| 模式 | 路径 | fetch |
|------|------|-------|
| `mockMode=true`（默认） | `mockAdapter(fn)` → `request(fn)` | **无** |
| `mockMode=false` | `httpRequest({ method, path, body })` → dispatch | **有** |

### 4.4 Fallback 规则摘要

| 操作类型 | HTTP 失败 | mockFallback=true (dev) |
|----------|-----------|-------------------------|
| GET 读 | Toast + fallback seed | 回退 mockAdapter |
| POST/PATCH 写 | Toast + fail | **不回退**（避免脏状态） |
| 401 | 清 token → login | 同左 |

---

## 5. Service → REST 契约（全量）

共 **8 个 service**、**48 个前端方法**（含 1 个 sync 本地方法 `canCreateMeetup`、1 个 dev-only `resetMockSession`）。

模板字段：**接口名称 | Method | Path | Params | Body | Response data | Error codes | Token | Mock fallback**

---

### 5.1 authService

对应 [`authService.ts`](../../src/services/authService.ts)

#### 5.1.1 微信登录

| 项 | 值 |
|----|-----|
| 前端方法 | `login()` |
| Method | `POST` |
| Path | `/auth/wechat-login` |
| Token | 否 |
| Mock fallback | 无（写操作） |

**Request body:**

```json
{
  "code": "wx_oauth_code_from_miniprogram"
}
```

**Response data:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 7200,
  "auth": {
    "loggedIn": true,
    "onboardingDone": false,
    "profileConfirmed": false
  },
  "user": {
    "id": "u0",
    "name": "李明",
    "company": "和拍科技",
    "title": "产品经理",
    "matchScore": 92,
    "supply": ["产品策略"],
    "demand": ["企业客户"]
  }
}
```

**Error codes:** `VALIDATION_ERROR`, `AUTH_FORBIDDEN`, `INTERNAL_ERROR`

**前端 dispatch:** `{ type: 'LOGIN' }`（Phase 5.1 可扩展 HYDRATE user）

---

#### 5.1.2 完成 onboarding

| 项 | 值 |
|----|-----|
| 前端方法 | `completeOnboarding(payload?)` |
| Method | `POST` |
| Path | `/auth/onboarding` |
| Token | 是 |

**Request body** (`OnboardingPayload`, 均可选):

```json
{
  "name": "李明",
  "company": "和拍科技",
  "title": "产品经理",
  "supply": ["产品策略", "AI 工具"],
  "demand": ["企业客户", "出海渠道"]
}
```

**Response data:** `User`（更新后的 currentUser）

**Error codes:** `AUTH_UNAUTHORIZED`, `VALIDATION_ERROR`

**前端 dispatch:** `{ type: 'COMPLETE_ONBOARDING', payload }`

---

#### 5.1.3 确认资料

| 项 | 值 |
|----|-----|
| 前端方法 | `confirmProfile()` |
| Method | `POST` |
| Path | `/auth/profile/confirm` |
| Token | 是 |

**Response data:**

```json
{
  "loggedIn": true,
  "onboardingDone": true,
  "profileConfirmed": true
}
```

**前端 dispatch:** `{ type: 'CONFIRM_PROFILE' }`

---

#### 5.1.4 获取当前用户

| 项 | 值 |
|----|-----|
| 前端方法 | `getCurrentUser()` |
| Method | `GET` |
| Path | `/auth/me` |
| Token | 是 |
| Mock fallback | `getState().currentUser` |

**Response data:** `User`

**Error codes:** `AUTH_UNAUTHORIZED`, `NOT_FOUND`

---

#### 5.1.5 更新资料

| 项 | 值 |
|----|-----|
| 前端方法 | `updateProfile(payload)` |
| Method | `PATCH` |
| Path | `/auth/profile` |
| Token | 是 |

**Request body** (`ProfileUpdatePayload`):

```json
{
  "name": "李明",
  "company": "和拍科技",
  "title": "产品经理",
  "supply": ["产品策略"],
  "demand": ["企业客户"],
  "outfitDesc": "深蓝色西装",
  "wechatPublic": true,
  "phonePublic": false
}
```

**Response data:** `User`

**前端 dispatch:** `{ type: 'UPDATE_PROFILE', payload }`

---

#### 5.1.6 登出

| 项 | 值 |
|----|-----|
| 前端方法 | `logout()` |
| Method | `POST` |
| Path | `/auth/logout` |
| Token | 是 |

**Response data:**

```json
{ "loggedIn": false }
```

**前端 dispatch:** `LOGIN` + `HYDRATE` seed

---

#### 5.1.7 重置 Mock 会话（dev-only）

| 项 | 值 |
|----|-----|
| 前端方法 | `resetMockSession()` |
| REST | **无** — 仅 mock 模式本地 `resetToSeed()` |
| 说明 | Phase 5.1 保留；真实环境由后端 session 管理 |

---

### 5.2 activityService

对应 [`activityService.ts`](../../src/services/activityService.ts)

#### 5.2.1 活动列表

| 项 | 值 |
|----|-----|
| 前端方法 | `getActivities()` |
| Method | `GET` |
| Path | `/activities` |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:**

```json
[
  {
    "id": "act1",
    "name": "IXDC 2026 国际体验设计大会",
    "inviteCode": "IXDC2026",
    "meta": "2026-05-20 ~ 2026-05-22"
  }
]
```

---

#### 5.2.2 当前活动

| 项 | 值 |
|----|-----|
| 前端方法 | `getCurrentActivity()` |
| Method | `GET` |
| Path | `/activities/current` |
| Token | 是 |
| Mock fallback | `activities[0]` |

**Response data:** `Activity`

---

#### 5.2.3 切换活动

| 项 | 值 |
|----|-----|
| 前端方法 | `switchActivity(activityId)` |
| Method | `POST` |
| Path | `/activities/{activityId}/switch` |
| Token | 是 |

**Response data:** `Activity`（切换后的当前活动）

**Error codes:** `NOT_FOUND`, `AUTH_FORBIDDEN`

**前端 dispatch:** `{ type: 'SWITCH_ACTIVITY', activityId }`

---

#### 5.2.4 活动详情

| 项 | 值 |
|----|-----|
| 前端方法 | `getActivityDetail(activityId)` |
| Method | `GET` |
| Path | `/activities/{activityId}` |
| Token | 是 |
| Mock fallback | `null` |

**Response data:** `Activity`

**Error codes:** `NOT_FOUND`

---

### 5.3 matchService

对应 [`matchService.ts`](../../src/services/matchService.ts)

#### 5.3.1 推荐列表

| 项 | 值 |
|----|-----|
| 前端方法 | `getRecommendations()` |
| Method | `GET` |
| Path | `/match/recommendations` |
| Query | `activityId`（可选，默认当前活动） |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:** `User[]`

```json
[
  {
    "id": "u3",
    "name": "Alice Chen",
    "company": "未来科技",
    "title": "设计总监",
    "matchScore": 98,
    "avatar": "/assets/...",
    "supply": ["团队管理经验"],
    "demand": ["AI 设计工具"],
    "reason": "匹配度 98%..."
  }
]
```

---

#### 5.3.2 用户详情

| 项 | 值 |
|----|-----|
| 前端方法 | `getUserDetail(userId)` |
| Method | `GET` |
| Path | `/users/{userId}` |
| Token | 是 |
| Mock fallback | `null` |

**Response data:** `User`

**Error codes:** `NOT_FOUND`

---

#### 5.3.3 收藏用户

| 项 | 值 |
|----|-----|
| 前端方法 | `favoriteUser(userId)` |
| Method | `POST` |
| Path | `/match/favorites/{userId}` |
| Token | 是 |

**Response data:**

```json
{ "userId": "u3", "favorited": true }
```

**前端 dispatch:** `{ type: 'FAVORITE_USER', userId }`

---

#### 5.3.4 取消收藏

| 项 | 值 |
|----|-----|
| 前端方法 | `unfavoriteUser(userId)` |
| Method | `DELETE` |
| Path | `/match/favorites/{userId}` |
| Token | 是 |

**Response data:**

```json
{ "userId": "u3", "favorited": false }
```

**前端 dispatch:** `{ type: 'UNFAVORITE_USER', userId }`

---

#### 5.3.5 交换名片

| 项 | 值 |
|----|-----|
| 前端方法 | `exchangeCard(userId)` |
| Method | `POST` |
| Path | `/match/exchange-card/{userId}` |
| Token | 是 |

**Response data:**

```json
{ "userId": "u3", "exchanged": true }
```

**前端 dispatch:** `{ type: 'FAVORITE_USER', userId }`（当前 mock 行为）

---

#### 5.3.6 破冰话题

| 项 | 值 |
|----|-----|
| 前端方法 | `getIcebreakers(userId)` |
| Method | `GET` |
| Path | `/ai/icebreakers` |
| Query | `userId` |
| Token | 是 |
| 说明 | 见 [5.7 aiService](#57-aiservice) |

---

#### 5.3.7 约见配额

| 项 | 值 |
|----|-----|
| 前端方法 | `getQuota()` |
| Method | `GET` |
| Path | `/match/quota` |
| Token | 是 |
| Mock fallback | `{ used: 0, total: 5, resetAt: "", canSend: false }` |

**Response data:**

```json
{
  "used": 2,
  "total": 5,
  "resetAt": "2026-05-28T00:00:00+08:00",
  "canSend": true
}
```

**Error codes:** `AUTH_UNAUTHORIZED`

---

#### 5.3.8 是否可发约见（客户端 derived）

| 项 | 值 |
|----|-----|
| 前端方法 | `canCreateMeetup()` |
| REST | **无独立接口** |
| 说明 | 同步读取 `getQuota().canSend` 或本地 reducer `canCreateMeetup(state)` |

---

### 5.4 meetupService

对应 [`meetupService.ts`](../../src/services/meetupService.ts)

#### 5.4.1 创建约见卡

| 项 | 值 |
|----|-----|
| 前端方法 | `createMeetupCard(userId, payload)` |
| Method | `POST` |
| Path | `/meetups` |
| Token | 是 |

**Request body:**

```json
{
  "peerUserId": "u3",
  "time": "2026-05-27 14:30",
  "pointId": "mp1",
  "point": "主会场 A 区咖啡台"
}
```

**Response data:** `Meetup`

```json
{
  "id": "meetup-4",
  "fromUserId": "u0",
  "toUserId": "u3",
  "status": "pending",
  "time": "2026-05-27 14:30",
  "point": "主会场 A 区咖啡台",
  "pointId": "mp1",
  "code": "A-04",
  "createdAt": 1716789000000
}
```

**Error codes:** `QUOTA_EXCEEDED`, `CONFLICT`, `NOT_FOUND`, `VALIDATION_ERROR`

**前端 dispatch:** `{ type: 'CREATE_MEETUP_CARD', userId, payload }`

---

#### 5.4.2 约见 inbox

| 项 | 值 |
|----|-----|
| 前端方法 | `getMeetupInbox()` |
| Method | `GET` |
| Path | `/meetups/inbox` |
| Query | `page`, `limit`（可选） |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:** `Meetup[]`（含 peer 用户信息扩展，可选 `peer: User`）

---

#### 5.4.3 约见详情

| 项 | 值 |
|----|-----|
| 前端方法 | `getMeetupDetail(meetupId)` |
| Method | `GET` |
| Path | `/meetups/{meetupId}` |
| Token | 是 |
| Mock fallback | `null` |

**Response data:** `Meetup` + 可选 `peer: User`

**Error codes:** `NOT_FOUND`

---

#### 5.4.4 同意见面

| 项 | 值 |
|----|-----|
| 前端方法 | `acceptMeetup(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/accept` |
| Token | 是 |

**Response data:** `Meetup`（status: `accepted`）

**Error codes:** `STATE_INVALID`, `NOT_FOUND`

**前端 dispatch:** `{ type: 'ACCEPT_MEETUP', meetupId }`

---

#### 5.4.5 拒绝约见

| 项 | 值 |
|----|-----|
| 前端方法 | `rejectMeetup(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/reject` |
| Token | 是 |

**Response data:** `Meetup`（status: `rejected`）

**前端 dispatch:** `{ type: 'REJECT_MEETUP', meetupId }`

---

#### 5.4.6 改期

| 项 | 值 |
|----|-----|
| 前端方法 | `rescheduleMeetup(meetupId, payload)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/reschedule` |
| Token | 是 |

**Request body** (`ReschedulePayload`):

```json
{
  "time": "2026-05-27 16:00",
  "point": "B 区签到处",
  "pointId": "mp2",
  "reason": "临时会议"
}
```

**Response data:** `Meetup`（status: `rescheduled` 或 `accepted`）

**前端 dispatch:** `{ type: 'RESCHEDULE_MEETUP', meetupId, payload }`

---

#### 5.4.7 开始找人

| 项 | 值 |
|----|-----|
| 前端方法 | `startFinding(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/finding/start` |
| Token | 是 |

**Response data:** `Meetup`（status: `finding`）

**前端 dispatch:** `{ type: 'START_FINDING', meetupId }`

---

#### 5.4.8 确认到达

| 项 | 值 |
|----|-----|
| 前端方法 | `confirmArrived(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/arrived` |
| Token | 是 |

**Response data:** `Meetup`

**前端 dispatch:** `{ type: 'CONFIRM_ARRIVED', meetupId }`

---

#### 5.4.9 确认碰面

| 项 | 值 |
|----|-----|
| 前端方法 | `confirmMet(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/met` |
| Token | 是 |

**Response data:** `Meetup`（status: `met`）

**前端 dispatch:** `{ type: 'CONFIRM_MET', meetupId }`

---

#### 5.4.10 标记未碰面

| 项 | 值 |
|----|-----|
| 前端方法 | `markMissed(meetupId)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/missed` |
| Token | 是 |

**Response data:** `Meetup`（status: `missed`）

**前端 dispatch:** `{ type: 'MARK_MISSED', meetupId }`

---

#### 5.4.11 取消约见

| 项 | 值 |
|----|-----|
| 前端方法 | `cancelMeetup(meetupId, reason?)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/cancel` |
| Token | 是 |

**Request body:**

```json
{ "reason": "临时有事" }
```

**Response data:** `Meetup`（status: `cancelled`）

**前端 dispatch:** `{ type: 'CANCEL_MEETUP', meetupId, reason }`

---

#### 5.4.12 相认码

| 项 | 值 |
|----|-----|
| 前端方法 | `getRecognitionCode(meetupId)` |
| Method | `GET` |
| Path | `/meetups/{meetupId}/recognition-code` |
| Token | 是 |
| Mock fallback | `{ code: "A-00", meetupId }` |

**Response data:**

```json
{
  "meetupId": "meetup-1",
  "code": "A-01"
}
```

---

#### 5.4.13 见面地点列表

| 项 | 值 |
|----|-----|
| 前端方法 | `getMeetingPoints()` |
| Method | `GET` |
| Path | `/meetups/meeting-points` |
| Query | `activityId`（可选） |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:** `MeetingPoint[]`

```json
[
  { "id": "mp1", "name": "主会场 A 区咖啡台", "walkMinutes": 3 },
  { "id": "mp2", "name": "B 区签到处", "walkMinutes": 5 }
]
```

---

### 5.5 crmService

对应 [`crmService.ts`](../../src/services/crmService.ts)

#### 5.5.1 联系人列表

| 项 | 值 |
|----|-----|
| 前端方法 | `getContacts(tabKey?)` |
| Method | `GET` |
| Path | `/crm/contacts` |
| Query | `tab=all\|pending\|progress\|closed\|none` |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:** `Contact[]`

---

#### 5.5.2 联系人详情

| 项 | 值 |
|----|-----|
| 前端方法 | `getContactDetail(contactId)` |
| Method | `GET` |
| Path | `/crm/contacts/{contactId}` |
| Token | 是 |
| Mock fallback | `null` |

**Response data:** `Contact`

**Error codes:** `NOT_FOUND`

---

#### 5.5.3 保存备忘

| 项 | 值 |
|----|-----|
| 前端方法 | `saveMemo(meetupId, payload)` |
| Method | `POST` |
| Path | `/meetups/{meetupId}/memo` |
| Token | 是 |

**Request body** (`SaveMemoPayload`):

```json
{
  "intent": "寻求设计合作",
  "actions": ["发送案例", "约下次深聊"],
  "followUpAt": "2026-06-01",
  "note": "对方对 AI 设计工具很感兴趣"
}
```

**Response data:**

```json
{
  "meetup": { "id": "meetup-1", "status": "met", "...": "..." },
  "contactId": "contact-3"
}
```

**前端 dispatch:** `{ type: 'SAVE_MEMO', meetupId, payload }` → 页面跳转 `/crm`

---

#### 5.5.4 跟进列表

| 项 | 值 |
|----|-----|
| 前端方法 | `getFollowUps()` |
| Method | `GET` |
| Path | `/crm/follow-ups` |
| Token | 是 |
| Mock fallback | `[]` |

**Response data:** `FollowUp[]`

---

#### 5.5.5 更新跟进

| 项 | 值 |
|----|-----|
| 前端方法 | `updateFollowUp(followUpId, payload)` |
| Method | `PATCH` |
| Path | `/crm/follow-ups/{followUpId}` |
| Token | 是 |

**Request body:**

```json
{
  "action": "发送合作方案",
  "dueAt": "2026-06-05",
  "status": "progressing"
}
```

**Response data:** `FollowUp`

**前端 dispatch:** `{ type: 'UPDATE_FOLLOWUP', followUpId, payload }`

---

#### 5.5.6 标记跟进完成

| 项 | 值 |
|----|-----|
| 前端方法 | `markFollowUpDone(followUpId)` |
| Method | `POST` |
| Path | `/crm/follow-ups/{followUpId}/done` |
| Token | 是 |

**Response data:** `FollowUp`（status: `done`）

**前端 dispatch:** `{ type: 'MARK_FOLLOWUP_DONE', followUpId }`

---

#### 5.5.7 更新联系人状态

| 项 | 值 |
|----|-----|
| 前端方法 | `updateContactStatus(contactId, status)` |
| Method | `PATCH` |
| Path | `/crm/contacts/{contactId}/status` |
| Token | 是 |

**Request body:**

```json
{ "status": "progressing" }
```

**Response data:** `Contact`

**Error codes:** `STATE_INVALID`

**前端 dispatch:** `{ type: 'UPDATE_CONTACT_STATUS', contactId, status }`

---

#### 5.5.8 标记推进中（shortcut）

| 项 | 值 |
|----|-----|
| 前端方法 | `markProgressing(contactId)` |
| Method | `POST` |
| Path | `/crm/contacts/{contactId}/mark-progressing` |
| Token | 是 |

等价于 `status: "progressing"`

**前端 dispatch:** `{ type: 'UPDATE_CONTACT_STATUS', contactId, status: 'progressing' }`

---

#### 5.5.9 标记成交（shortcut）

| 项 | 值 |
|----|-----|
| 前端方法 | `markDealClosed(contactId)` |
| Method | `POST` |
| Path | `/crm/contacts/{contactId}/mark-deal-closed` |
| Token | 是 |

**前端 dispatch:** `{ type: 'MARK_DEAL_CLOSED', contactId }`

---

#### 5.5.10 标记暂无需求（shortcut）

| 项 | 值 |
|----|-----|
| 前端方法 | `markNoNeed(contactId)` |
| Method | `POST` |
| Path | `/crm/contacts/{contactId}/mark-no-need` |
| Token | 是 |

**Request body:** 无（或 `{ "status": "no_need" }`）

**前端 dispatch:** `{ type: 'UPDATE_CONTACT_STATUS', contactId, status: 'no_need' }`

---

#### 5.5.11 创建跟进

| 项 | 值 |
|----|-----|
| 前端方法 | `createFollowUp(contactId, payload)` |
| Method | `POST` |
| Path | `/crm/contacts/{contactId}/follow-ups` |
| Token | 是 |

**Request body** (`FollowUpPayload`):

```json
{
  "action": "发送合作方案",
  "dueAt": "2026-06-05"
}
```

**Response data:** `FollowUp`

**前端 dispatch:** `{ type: 'CREATE_FOLLOWUP', contactId, payload }`

---

### 5.6 scanService

对应 [`scanService.ts`](../../src/services/scanService.ts)

前端路由表（与 `SCAN_ROUTES` 对齐）：

| type | route |
|------|-------|
| card | `/card/u1` |
| activity | `/activity/switch` |
| meetup | `/meetup/1` |
| invalid | `/scan?type=invalid` |
| expired | `/scan?type=expired` |

#### 5.6.1 解析扫码结果（通用）

| 项 | 值 |
|----|-----|
| 前端方法 | `resolveScanResult(type)` |
| Method | `GET` |
| Path | `/scan/resolve` |
| Query | `type=card\|activity\|meetup\|invalid\|expired` |
| Token | 可选 |
| Mock fallback | `{ type, route: '/home' }` |

**Response data:**

```json
{
  "type": "card",
  "route": "/card/u1",
  "targetId": "u1"
}
```

---

#### 5.6.2 解码二维码（推荐生产用法）

| 项 | 值 |
|----|-----|
| 前端方法 | `handleCardScan` / `handleActivityScan` / `handleMeetupScan` |
| Method | `POST` |
| Path | `/scan/decode` |
| Token | 可选 |

**Request body:**

```json
{
  "qrPayload": "hepai://card/u1",
  "raw": "base64_or_url_content"
}
```

**Response data:**

```json
{
  "type": "card",
  "route": "/card/u1",
  "targetId": "u1"
}
```

**Error codes:** `NOT_FOUND` → type `invalid`；过期码 → type `expired`

---

#### 5.6.3 无效码 / 过期码

| 项 | 值 |
|----|-----|
| 前端方法 | `handleInvalidScan()` / `handleExpiredScan()` |
| Method | — |
| 说明 | 前端本地态；decode 返回 `type: invalid\|expired` 时 **不跳转 card** |
| route | 固定 `/scan?type=invalid` 或 `/scan?type=expired` |

---

### 5.7 aiService

对应 [`aiService.ts`](../../src/services/aiService.ts)

#### 5.7.1 破冰话题

| 项 | 值 |
|----|-----|
| 前端方法 | `getIcebreakers(userId)` |
| Method | `GET` |
| Path | `/ai/icebreakers` |
| Query | `userId` |
| Token | 是 |
| Mock fallback | `{ userId, topics: [...ICEBREAKERS] }` |

**Response data:**

```json
{
  "userId": "u3",
  "topics": [
    "你们团队最近在 AI 设计工具上有哪些实践？",
    "对 B 端体验体系搭建有什么心得？"
  ]
}
```

---

#### 5.7.2 解析商务画像（上传）

| 项 | 值 |
|----|-----|
| 前端方法 | `mockParseProfile(payload)` |
| Method | `POST` |
| Path | `/ai/profile/parse` |
| Token | 是 |

**Request body:**

```json
{
  "fileName": "resume.pdf",
  "industry": "科技互联网",
  "title": "产品总监"
}
```

**Response data:**

```json
{
  "confidence": 0.86,
  "parsed": {
    "industry": "科技互联网",
    "title": "产品总监",
    "supply": ["产品设计", "团队管理"],
    "demand": ["A轮融资", "渠道合作"]
  },
  "source": "resume.pdf"
}
```

---

#### 5.7.3 增强匹配理由

| 项 | 值 |
|----|-----|
| 前端方法 | `enhanceMatchReason(userId)` |
| Method | `GET` |
| Path | `/ai/match-reason/{userId}` |
| Token | 是 |
| Mock fallback | 默认推荐语 + matchScore 85 |

**Response data:**

```json
{
  "userId": "u3",
  "reason": "双方在 AI 设计工具与团队管理方面高度互补，建议优先安排线下约见。",
  "matchScore": 98
}
```

---

### 5.8 notificationService

对应 [`notificationService.ts`](../../src/services/notificationService.ts)

#### 5.8.1 订阅通知

| 项 | 值 |
|----|-----|
| 前端方法 | `mockSubscribe()` |
| Method | `POST` |
| Path | `/notifications/subscribe` |
| Token | 是 |

**Request body:**

```json
{
  "channel": "wechat_miniprogram",
  "templateIds": ["tmpl_meetup_accepted"]
}
```

**Response data:**

```json
{ "subscribed": true }
```

---

#### 5.8.2 订阅状态

| 项 | 值 |
|----|-----|
| 前端方法 | `getSubscribeStatus()` |
| Method | `GET` |
| Path | `/notifications/subscribe/status` |
| Token | 是 |
| Mock fallback | `{ subscribed: false }` |

**Response data:**

```json
{ "subscribed": true }
```

---

#### 5.8.3 发送通知（dev/admin）

| 项 | 值 |
|----|-----|
| 前端方法 | `mockSendNotification(payload)` |
| Method | `POST` |
| Path | `/notifications/send` |
| Token | 是（admin scope） |

**Request body:**

```json
{
  "title": "约见已确认",
  "body": "Alice Chen 已同意您的约见请求"
}
```

**Response data:**

```json
{
  "sent": true,
  "payload": { "title": "...", "body": "..." },
  "at": 1716789000000
}
```

---

#### 5.8.4 取消订阅

| 项 | 值 |
|----|-----|
| 前端方法 | `mockRejectSubscribe()` |
| Method | `DELETE` |
| Path | `/notifications/subscribe` |
| Token | 是 |

**Response data:**

```json
{ "subscribed": false }
```

---

### 5.9 REST 端点汇总（46 个）

| # | Method | Path | Service |
|---|--------|------|---------|
| 1 | POST | `/auth/wechat-login` | auth |
| 2 | POST | `/auth/onboarding` | auth |
| 3 | POST | `/auth/profile/confirm` | auth |
| 4 | GET | `/auth/me` | auth |
| 5 | PATCH | `/auth/profile` | auth |
| 6 | POST | `/auth/logout` | auth |
| 7 | GET | `/activities` | activity |
| 8 | GET | `/activities/current` | activity |
| 9 | POST | `/activities/{id}/switch` | activity |
| 10 | GET | `/activities/{id}` | activity |
| 11 | GET | `/match/recommendations` | match |
| 12 | GET | `/users/{userId}` | match |
| 13 | POST | `/match/favorites/{userId}` | match |
| 14 | DELETE | `/match/favorites/{userId}` | match |
| 15 | POST | `/match/exchange-card/{userId}` | match |
| 16 | GET | `/match/quota` | match |
| 17 | POST | `/meetups` | meetup |
| 18 | GET | `/meetups/inbox` | meetup |
| 19 | GET | `/meetups/{id}` | meetup |
| 20 | POST | `/meetups/{id}/accept` | meetup |
| 21 | POST | `/meetups/{id}/reject` | meetup |
| 22 | POST | `/meetups/{id}/reschedule` | meetup |
| 23 | POST | `/meetups/{id}/finding/start` | meetup |
| 24 | POST | `/meetups/{id}/arrived` | meetup |
| 25 | POST | `/meetups/{id}/met` | meetup |
| 26 | POST | `/meetups/{id}/missed` | meetup |
| 27 | POST | `/meetups/{id}/cancel` | meetup |
| 28 | GET | `/meetups/{id}/recognition-code` | meetup |
| 29 | GET | `/meetups/meeting-points` | meetup |
| 30 | POST | `/meetups/{id}/memo` | crm |
| 31 | GET | `/crm/contacts` | crm |
| 32 | GET | `/crm/contacts/{id}` | crm |
| 33 | GET | `/crm/follow-ups` | crm |
| 34 | PATCH | `/crm/follow-ups/{id}` | crm |
| 35 | POST | `/crm/follow-ups/{id}/done` | crm |
| 36 | PATCH | `/crm/contacts/{id}/status` | crm |
| 37 | POST | `/crm/contacts/{id}/mark-progressing` | crm |
| 38 | POST | `/crm/contacts/{id}/mark-deal-closed` | crm |
| 39 | POST | `/crm/contacts/{id}/mark-no-need` | crm |
| 40 | POST | `/crm/contacts/{id}/follow-ups` | crm |
| 41 | GET | `/scan/resolve` | scan |
| 42 | POST | `/scan/decode` | scan |
| 43 | GET | `/ai/icebreakers` | ai |
| 44 | POST | `/ai/profile/parse` | ai |
| 45 | GET | `/ai/match-reason/{userId}` | ai |
| 46 | POST/GET/DELETE | `/notifications/subscribe` 等 | notification |

---

## 6. Mock Fallback 规则

### 6.1 全局规则

| 条件 | 行为 |
|------|------|
| `mockMode=true` | 始终 `mockAdapter`，不读 env，**零 fetch** |
| `mockMode=false` + 写操作失败 | `fail(null, message)`，Toast，**不回退** |
| `mockMode=false` + 读操作失败 + dev fallback | `fallbackResponse(seedData, error)` |
| HTTP 401 | 清 token，跳转 `/login` |
| HTTP 429 | 跳转 `/quota-limit` 或 Toast |

### 6.2 分域 fallback 默认值

| Service | 方法类型 | fallback 值 |
|---------|----------|-------------|
| auth | getCurrentUser | localStorage hydrate 的 currentUser |
| activity | getActivities | `[]` |
| activity | getCurrentActivity | `activities[0]` |
| match | getRecommendations | `[]` |
| match | getUserDetail | `null` |
| match | getQuota | `{ used:0, total:5, resetAt:'', canSend:false }` |
| meetup | getMeetupInbox | `[]` |
| meetup | getMeetupDetail | `null` |
| meetup | getRecognitionCode | `{ code:'A-00', meetupId }` |
| meetup | getMeetingPoints | `[]` |
| crm | getContacts / getFollowUps | `[]` |
| crm | getContactDetail | `null` |
| scan | resolveScanResult | `{ type, route:'/home' }` |
| ai | getIcebreakers / enhanceMatchReason | seed topics / 默认文案 |
| notification | getSubscribeStatus | `{ subscribed:false }` |

---

## 7. 真实 API 接入顺序

推荐按依赖关系渐进替换，每域完成后跑 [`acceptance-phase-4-regression.mjs`](../../scripts/acceptance-phase-4-regression.mjs) 回归。

```mermaid
flowchart LR
  auth[auth] --> activity[activity]
  activity --> match[match]
  match --> meetup[meetup]
  meetup --> crm[crm]
  crm --> scan[scan]
  scan --> ai[ai]
  ai --> notification[notification]
```

### 7.1 auth（第 1 步）

| 替换方法 | dispatch 映射 | 验收 |
|----------|---------------|------|
| login, logout | LOGIN, HYDRATE | 登录 → onboarding 流程 |
| completeOnboarding, confirmProfile | COMPLETE_ONBOARDING, CONFIRM_PROFILE | 10 步主流程 1–3 |
| getCurrentUser, updateProfile | UPDATE_PROFILE | Profile 编辑 |

**前置：** token 存储（localStorage `hepai-access-token`）、401 拦截

### 7.2 activity（第 2 步）

| 替换方法 | dispatch | 验收 |
|----------|----------|------|
| getActivities, getCurrentActivity, switchActivity | SWITCH_ACTIVITY | Home 活动名、ActivitySwitch |
| getActivityDetail | — | 活动详情页 |

### 7.3 match（第 3 步）

| 替换方法 | dispatch | 验收 |
|----------|----------|------|
| getRecommendations, getUserDetail | — | Match 卡片栈 |
| favoriteUser, unfavoriteUser, exchangeCard | FAVORITE_USER, UNFAVORITE_USER | 收藏 |
| getQuota | — | QuotaLimit 门槛 |

### 7.4 meetup（第 4 步）

| 替换方法 | dispatch | 验收 |
|----------|----------|------|
| createMeetupCard | CREATE_MEETUP_CARD | 发约见 + 去重 |
| getMeetupInbox, acceptMeetup | ACCEPT_MEETUP | Inbox |
| startFinding, confirmMet | START_FINDING, CONFIRM_MET | FindMode → Memo |
| 其余状态流转 | 对应 action | MeetupDetail 全态 |

### 7.5 crm（第 5 步）

| 替换方法 | dispatch | 验收 |
|----------|----------|------|
| saveMemo | SAVE_MEMO | 跳转 `/crm` |
| getContacts, getContactDetail | — | CRM Tab |
| markProgressing | UPDATE_CONTACT_STATUS | ContactDetail |

### 7.6 scan（第 6 步）

| 替换方法 | 说明 | 验收 |
|----------|------|------|
| decode / resolve | 5 态 route 映射 | scan 24–28 截图 + invalid/expired 不跳 card |

### 7.7 ai（第 7 步）

| 替换方法 | 验收 |
|----------|------|
| getIcebreakers, mockParseProfile, enhanceMatchReason | Icebreaker、Onboarding 解析 |

### 7.8 notification（第 8 步）

| 替换方法 | 验收 |
|----------|------|
| subscribe / status | 订阅弹窗（如有） |

---

## 8. Phase 5.1 下一步开发计划

| 序号 | 任务 | 产出 | 约束 |
|------|------|------|------|
| 5.1.1 | 环境变量落地 | 更新 `request.ts`、新建 `.env.example` | **默认 VITE_MOCK_MODE=true** |
| 5.1.2 | HTTP 客户端 | `src/services/httpClient.ts`（token、fetch、错误映射） | mockMode=true 时不调用 |
| 5.1.3 | 扩展 ApiResponse | `types.ts` 增加 `code?`，保留 `error?` | 向后兼容 |
| 5.1.4 | auth 域接入 | `authService` 双路径（mock / http） | 逐方法开关 |
| 5.1.5 | activity 域接入 | `activityService` 双路径 | 同上 |
| 5.1.6 | audit:phase-5 | `scripts/audit-phase-5.mjs` | mockMode=true 时 Network 0 请求 |
| 5.1.7 | 回归 + 报告 | `acceptance/phase-5/report.md` | 引用 phase-4 回归脚本 |

### 8.1 Phase 5.1 验收标准

1. 未设置 env 时行为与 Phase 4 完全一致
2. `npm run build` 通过
3. `npm run audit:phase-4` 仍通过（页面无 direct dispatch）
4. mockMode=true 时 DevTools Network 无 `/api/v1` 请求
5. mockMode=false 时可手动联调 localhost 后端（可选）

### 8.2 不在 Phase 5.1 范围

- 修改 `appReducer` / store 结构
- 修改 UI / Figma / CSS
- 默认关闭 mockMode
- 全量 8 域一次性切换（按 7.1–7.8 顺序渐进）

---

## 附录 A：Phase 4 与 Phase 5.0 对照

| 项 | Phase 4（当前） | Phase 5.0（本文档） | Phase 5.1（下一步） |
|----|-----------------|---------------------|---------------------|
| mockMode | 硬编码 `true` | 设计 env 方案 | 读 `VITE_MOCK_MODE`，默认 true |
| baseURL | 硬编码 `/api/v1` | 设计 `VITE_API_BASE_URL` | 读 env |
| fetch | 无 | 设计 httpRequest | 实现 |
| ApiResponse.code | 无 | 文档定义 | TS 类型扩展 |
| API 契约 | 无 | **本文档** | 后端按文档实现 |

## 附录 B：相关文件

- [`src/services/request.ts`](../../src/services/request.ts)
- [`src/services/types.ts`](../../src/services/types.ts)
- [`src/services/mockAdapter.ts`](../../src/services/mockAdapter.ts)
- [`src/hooks/useAppActions.ts`](../../src/hooks/useAppActions.ts)
- [`acceptance/phase-4/final-acceptance-report.md`](../phase-4/final-acceptance-report.md)
