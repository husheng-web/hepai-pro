# 和拍 Pro — CloudBase 后端设计报告

**技术方案（已确定）：** 微信云开发 CloudBase（云数据库 + 云函数 + 云调用）  
**对齐基线：** [`src/types/domain.ts`](d:\code\hepai SaaS\hepai-web\src\types\domain.ts)、[`src/services/*`](d:\code\hepai SaaS\hepai-web\src\services)、[`acceptance/backend/api-contract-next.md`](d:\code\hepai SaaS\hepai-web\acceptance\backend\api-contract-next.md)、[`src/constants/status.ts`](d:\code\hepai SaaS\hepai-web\src\constants\status.ts)

**统一约定：**
- 云函数返回 `{ success, data, message?, code?, error? }`（与前端 `ApiResponse<T>` 一致）
- 业务主键：CloudBase `_id`（字符串）；对外 API 字段名 `id` = `_id`
- 身份：`openid`（云函数 `cloud.getWXContext().OPENID`）；业务用户引用字段 `userId` = `users._id`
- 时间：`createdAt` / `updatedAt` 用 `serverDate()` 或 ISO8601；前端 mock 用 number 毫秒，云函数出参统一转 number 或 ISO 字符串（Phase 1 建议 number 毫秒兼容现有 reducer）
- 枚举：仅使用 [`status.ts`](d:\code\hepai SaaS\hepai-web\src\constants\status.ts) 英文 snake_case，禁止中文状态值入库

```mermaid
flowchart TB
  subgraph client [MiniProgram_or_H5]
    Pages --> useAppActions
    useAppActions --> Services
  end
  subgraph transport [ServiceLayer]
    Services --> request
    request -->|mockMode_true| mockAdapter
    request -->|mockMode_false| cloudbaseClient
  end
  subgraph cloud [CloudBase]
    cloudbaseClient --> CF_auth
    cloudbaseClient --> CF_meetup
    cloudbaseClient --> CF_crm
    CF_meetup --> DB[(CloudDatabase)]
    CF_crm --> DB
  end
```

---

## 一、CloudBase 数据库集合设计（13 集合）

### 1. `users` — 微信用户主表

| 字段 | 类型 | 必填 | 默认 | 说明 |
|------|------|------|------|------|
| `_id` | string | 是 | 自动 | 业务 userId |
| `openid` | string | 是 | — | 微信 openid，唯一 |
| `unionid` | string | 否 | null | 可选 |
| `sessionKey` | string | 否 | — | **仅云函数读写，禁止客户端** |
| `nickName` | string | 否 | '' | 微信昵称缓存 |
| `avatarUrl` | string | 否 | '' | 微信头像 |
| `creditScore` | number | 否 | 80 | 信用分 |
| `quotaUsed` | number | 否 | 0 | 当日发卡数 |
| `quotaTotal` | number | 否 | 5 | 配额上限 |
| `quotaResetAt` | date | 否 | 次日0点 | 配额重置时间 |
| `currentActivityId` | string | 否 | null | 当前活动 _id |
| `onboardingDone` | boolean | 否 | false | |
| `profileConfirmed` | boolean | 否 | false | |
| `deletedAt` | date | 否 | null | 软删除 |
| `createdAt` | date | 是 | serverDate | |
| `updatedAt` | date | 是 | serverDate | |

**索引：** `openid` 唯一；`currentActivityId`  
**关联：** 1:N → `user_profiles`、`activity_members`、`meetups`、`contacts`  
**权限：** 仅云函数读写（含 openid 敏感字段）

**示例：**
```json
{
  "_id": "u0",
  "openid": "oXXXX_current",
  "nickName": "李明",
  "avatarUrl": "cloud://avatar/u0.png",
  "creditScore": 88,
  "quotaUsed": 2,
  "quotaTotal": 5,
  "currentActivityId": "act1",
  "onboardingDone": true,
  "profileConfirmed": true,
  "createdAt": "2026-05-01T08:00:00.000Z",
  "updatedAt": "2026-05-25T10:00:00.000Z"
}
```

---

### 2. `user_profiles` — 活动内商务画像

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `openid` | string | 是 | 所属用户 |
| `userId` | string | 是 | = users._id |
| `activityId` | string | 是 | 活动范围 |
| `name` | string | 是 | 展示名 |
| `nameEn` | string | 否 | |
| `company` | string | 是 | |
| `title` | string | 是 | |
| `industry` | string | 否 | |
| `summary` | string | 否 | 简介 |
| `supply` | array\<string\> | 是 | [] |
| `demand` | array\<string\> | 是 | [] |
| `outfitDesc` | string | 否 | 今日穿着 |
| `matchScore` | number | 否 | 对当前查看者动态计算，可冗余缓存 |
| `reason` | string | 否 | AI 推荐理由缓存 |
| `wechatPublic` | boolean | 否 | false |
| `phonePublic` | boolean | 否 | false |
| `phone` | string | 否 | **敏感，仅授权可见** |
| `wechatId` | string | 否 | **敏感** |
| `visibility` | string | 否 | `public` / `activity_only` |
| `deletedAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** 复合唯一 `(userId, activityId)`；`activityId`；`openid + activityId`  
**关联：** N:1 `users`、`activities`  
**权限：** 本人可经云函数更新；同活动成员只读公开字段（云函数裁剪）

---

### 3. `activities` — 活动空间

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | 如 act1 |
| `name` | string | 是 | |
| `inviteCode` | string | 是 | 唯一，入驻校验 |
| `meta` | string | 否 | 时间地点文案 |
| `status` | string | 是 | `draft` / `active` / `ended` |
| `startAt` / `endAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `inviteCode` 唯一；`status`  
**权限：** 客户端只读；写仅管理端云函数

---

### 4. `activity_members` — 活动成员

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `activityId` | string | 是 | |
| `userId` | string | 是 | |
| `openid` | string | 是 | |
| `role` | string | 是 | `guest` / `vip` / `organizer` |
| `joinedAt` | date | 是 | |
| `deletedAt` | date | 否 | |

**索引：** 复合唯一 `(activityId, userId)`；`openid + activityId`  
**权限：** 仅云函数读写

---

### 5. `matches` — 匹配推荐

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `activityId` | string | 是 | |
| `userId` | string | 是 | 被推荐人（目标用户） |
| `viewerId` | string | 是 | 推荐给谁（当前用户） |
| `openid` | string | 是 | viewer openid |
| `matchScore` | number | 是 | 0-100 |
| `reason` | string | 否 | 规则/AI 理由 |
| `commonTopics` | array\<string\> | 否 | |
| `suggestedAction` | string | 否 | |
| `rank` | number | 否 | 排序 |
| `source` | string | 否 | `rule` / `ai` |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `(viewerId, activityId, rank)`；`(activityId, userId)`  
**关联：** 读时 join `user_profiles` 拼 User 卡片  
**权限：** 仅云函数读（按 viewerId 过滤）

---

### 6. `meetups` — 约见

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | meetupId，如 m1 |
| `activityId` | string | 是 | |
| `fromUserId` | string | 是 | 发起方 |
| `toUserId` | string | 是 | 接收方 |
| `fromOpenid` | string | 是 | |
| `toOpenid` | string | 是 | |
| `status` | string | 是 | MeetupStatus 枚举 |
| `time` | string | 是 | 展示时段文案 |
| `timeAt` | date | 否 | 结构化时间 |
| `pointId` | string | 是 | |
| `point` | string | 是 | 会合点名称 |
| `code` | string | 是 | 相认码 A-27 |
| `openingTopic` | string | 否 | |
| `cancelReason` | string | 否 | |
| `rescheduleReason` | string | 否 | |
| `expiredAt` | date | 否 | 过期时间 |
| `deletedAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `(fromUserId, activityId, status)`；`(toUserId, activityId, status)`；`activityId + status`；`code`（扫码）  
**状态枚举：** `pending|accepted|rejected|rescheduled|finding|met|missed|cancelled|expired`  
**权限：** 仅云函数读写；查询必须 from/to 包含当前 userId

**示例：**
```json
{
  "_id": "m1",
  "activityId": "act1",
  "fromUserId": "u1",
  "toUserId": "u0",
  "fromOpenid": "oPeer",
  "toOpenid": "oXXXX_current",
  "status": "accepted",
  "time": "今天 14:30",
  "pointId": "p1",
  "point": "A区咖啡吧立牌旁",
  "code": "A-27",
  "createdAt": 1716631200000,
  "updatedAt": 1716634800000
}
```

---

### 7. `meeting_points` — 会合点

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | pointId |
| `activityId` | string | 是 | |
| `name` | string | 是 | |
| `walkMinutes` | number | 否 | |
| `status` | string | 是 | `open` / `full` / `closed` |
| `sortOrder` | number | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `activityId`  
**权限：** 客户端只读（活动内）

---

### 8. `memos` — 商业备忘

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `meetupId` | string | 是 | |
| `contactId` | string | 是 | |
| `userId` | string | 是 | 记录人 |
| `openid` | string | 是 | |
| `activityId` | string | 是 | |
| `intent` | string | 是 | |
| `actions` | array\<string\> | 是 | |
| `followUpAt` | string | 是 | 计划跟进日 |
| `note` | string | 否 | |
| `deletedAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `meetupId` 唯一（一条约见一条备忘）；`contactId`；`userId + activityId`  
**权限：** 仅云函数读写

---

### 9. `contacts` — 人脉 CRM

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | contactId |
| `ownerUserId` | string | 是 | CRM 所属人 |
| `ownerOpenid` | string | 是 | |
| `peerUserId` | string | 是 | 对方 userId（原 userId） |
| `activityId` | string | 是 | |
| `status` | string | 是 | ContactStatus 枚举 |
| `intent` | string | 否 | hot/follow 等标签 |
| `memo` | string | 否 | 摘要 |
| `lastMeetAt` | string | 否 | |
| `nextAction` | string | 否 | |
| `followUpAt` | string | 否 | |
| `lastMeetupId` | string | 否 | |
| `deletedAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** 复合唯一 `(ownerUserId, peerUserId, activityId)`；`ownerUserId + status + activityId`  
**展示字段**（name/company/title/avatar/demand/supply）：读时从 `user_profiles` 聚合，避免冗余

---

### 10. `follow_ups` — 跟进任务

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `contactId` | string | 是 | |
| `userId` | string | 是 | 任务 owner |
| `openid` | string | 是 | |
| `activityId` | string | 是 | |
| `peerUserId` | string | 是 | 冗余便于查询 |
| `action` | string | 是 | |
| `dueAt` | string | 是 | |
| `status` | string | 是 | FollowUpStatus 枚举 |
| `deletedAt` | date | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `userId + status + dueAt`；`contactId`

---

### 11. `scan_codes` — 扫码解析

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `code` | string | 是 | 唯一码或 type 键 |
| `type` | string | 是 | `card` / `activity` / `meetup` / `invalid` / `expired` |
| `activityId` | string | 否 | |
| `targetUserId` | string | 否 | 名片 |
| `meetupId` | string | 否 | 相认码关联 |
| `route` | string | 是 | 小程序 path |
| `expiresAt` | date | 否 | |
| `status` | string | 是 | `active` / `expired` / `revoked` |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `code` 唯一；`type + activityId`  
**权限：** **禁止客户端直读**；仅 `scan` 云函数解析

---

### 12. `notifications` — 通知记录

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `openid` | string | 是 | 接收人 |
| `userId` | string | 是 | |
| `type` | string | 是 | `meetup_pending` / `meetup_accepted` / `follow_up_due` 等 |
| `title` | string | 是 | |
| `body` | string | 否 | |
| `payload` | object | 否 | meetupId/contactId 等 |
| `readAt` | date | 否 | |
| `subscribeMsgId` | string | 否 | 微信订阅消息 template |
| `status` | string | 是 | `pending` / `sent` / `failed` |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `openid + createdAt`；`status`

---

### 13. `ai_jobs` — AI 任务（可选，Phase 3）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | string | 是 | |
| `openid` | string | 是 | |
| `userId` | string | 是 | |
| `activityId` | string | 否 | |
| `jobType` | string | 是 | `parse_profile` / `icebreakers` / `match_reason` |
| `input` | object | 是 | |
| `output` | object | 否 | |
| `status` | string | 是 | `queued` / `running` / `done` / `failed` |
| `isFallback` | boolean | 否 | |
| `errorCode` | string | 否 | |
| `createdAt` / `updatedAt` | date | 是 | |

**索引：** `userId + jobType + createdAt`

---

## 二、CloudBase 云函数设计

**统一调用：**
```js
wx.cloud.callFunction({
  name: 'meetup',
  data: { action: 'createMeetupCard', payload: { peerUserId, time, pointId, point } }
})
```

**云函数公共层（每个函数内置）：**
- 解析 `OPENID`；查 `users` 得 `userId`
- 校验 `activityId`（来自 user.currentActivityId 或 payload）
- 统一错误码：`AUTH_UNAUTHORIZED` / `NOT_FOUND` / `STATE_INVALID` / `VALIDATION_ERROR` / `QUOTA_EXCEEDED`

### `auth` 云函数

| action | 入参 | 出参 | 读集合 | 写集合 | 前端 service |
|--------|------|------|--------|--------|--------------|
| `login` | `{ code? }` | `{ user, auth }` | users | users upsert | `authService.login` |
| `getCurrentUser` | — | `User + auth` | users, user_profiles | — | `getCurrentUser` |
| `updateProfile` | `ProfileUpdatePayload` | `User` | users, user_profiles | user_profiles | `updateProfile` |
| `joinActivity` | `{ inviteCode }` | `Activity` | activities, activity_members | activity_members, users.currentActivityId | `joinActivity` |
| `completeOnboarding` | `OnboardingPayload` | `User` | — | user_profiles, users | `completeOnboarding` |
| `confirmProfile` | `ProfileConfirmPayload` | `auth` | — | users, user_profiles | `confirmProfile` |

**权限：** 必须有效 openid；`joinActivity` 校验 inviteCode

---

### `activity` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `getActivities` | — | `Activity[]` | activities | — | `getActivities` |
| `switchCurrentActivity` | `{ activityId }` | `Activity` | activity_members | users | `switchActivity` |
| `getActivityDetail` | `{ activityId }` | `Activity` | activities | — | `getActivityDetail` |

---

### `match` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `getRecommendations` | — | `User[]` | matches, user_profiles | — | `getRecommendations` |
| `getUserDetail` | `{ userId }` | `User` | user_profiles, matches | — | `getUserDetail` |
| `favoriteUser` | `{ userId }` | — | contacts | contacts upsert status=favorited | `favoriteUser` |
| `unfavoriteUser` | `{ userId }` | — | contacts | contacts | `unfavoriteUser` |
| `exchangeCard` | `{ userId }` | — | contacts, users.quota | contacts, users.quotaUsed++ | `exchangeCard` |
| `getQuota` | — | `Quota + canSend` | users | — | `getQuota` |
| `getIcebreakers` | `{ userId }` | Phase1: mock 模板 | — | — | `getIcebreakers`（Phase3 调 ai） |

---

### `meetup` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `createMeetupCard` | `{ peerUserId, time, pointId, point }` | `Meetup` | users, meeting_points | meetups, contacts | `createMeetupCard` |
| `getMeetupInbox` | — | `Meetup[]+peers` | meetups | — | `getMeetupInbox` |
| `getMeetupDetail` | `{ meetupId }` | `Meetup+peer` | meetups | — | `getMeetupDetail` |
| `respondMeetup` | `{ meetupId, action: accept\|reject }` | `Meetup` | meetups | meetups, contacts, notifications | accept/reject |
| `rescheduleMeetup` | `{ meetupId, time, point?, pointId?, reason? }` | `Meetup` | meetups | meetups, notifications | `rescheduleMeetup` |
| `startFinding` | `{ meetupId }` | `Meetup` | meetups | meetups, contacts | `startFinding` |
| `confirmMet` | `{ meetupId }` | `Meetup` | meetups | meetups, contacts, 取消同 peer 活跃约见 | `confirmMet` |
| `markMissed` | `{ meetupId }` | `Meetup` | meetups | meetups | `markMissed` |
| `cancelMeetup` | `{ meetupId, reason? }` | `Meetup` | meetups | meetups | `cancelMeetup` |
| `setOpeningTopic` | `{ meetupId, topic }` | `Meetup` | meetups | meetups | `setOpeningTopic` |
| `getRecognitionCode` | `{ meetupId }` | `{ code, meetupId }` | meetups | — | `getRecognitionCode` |
| `getMeetingPoints` | — | `MeetingPoint[]` | meeting_points | — | `getMeetingPoints` |

**错误：** 非参与方 → `AUTH_FORBIDDEN`；非法状态 → `STATE_INVALID`

---

### `crm` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `getContacts` | `{ tab }` | `Contact[]` | contacts + profiles | — | `getContacts` |
| `getContactDetail` | `{ contactId }` | `Contact+User` | contacts | — | `getContactDetail` |
| `saveMemo` | `{ meetupId, intent, actions, followUpAt, note }` | `{ meetup, contactId }` | meetups | memos, contacts, follow_ups, meetups | `saveMemo` |
| `getFollowUps` | — | `FollowUp[]` | follow_ups | — | `getFollowUps` |
| `updateFollowUp` | `{ followUpId, ... }` | `FollowUp` | follow_ups | follow_ups, contacts | `updateFollowUp` |
| `markFollowUpDone` | `{ followUpId }` | `FollowUp` | follow_ups | follow_ups, contacts | `markFollowUpDone` |
| `updateContactStatus` | `{ contactId, status }` | `Contact` | contacts | contacts | `updateContactStatus` |
| `markProgressing` | `{ contactId }` | `Contact` | contacts | contacts status=progressing | `markProgressing` |
| `markDealClosed` | `{ contactId }` | `Contact` | contacts | contacts, follow_ups | `markDealClosed` |
| `markNoNeed` | `{ contactId }` | `Contact` | contacts | contacts | `markNoNeed` |
| `createFollowUp` | `{ contactId, action, dueAt }` | `FollowUp` | contacts | follow_ups | `createFollowUp` |

---

### `scan` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `resolveScanResult` | `{ type, rawCode? }` | `{ type, route }` | scan_codes, meetups | — | `resolveScanResult` / handle*Scan |

**防越权：** 仅返回当前用户有权访问的 route；meetup 码校验参与关系

---

### `notification` 云函数

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `getSubscribeStatus` | — | `{ subscribed }` | users 或独立 prefs | — | `getSubscribeStatus` |
| `updateSubscribeStatus` | `{ subscribed }` | — | — | users / notifications prefs | mockSubscribe |
| `createNotification` | `{ type, title, body, payload }` | — | — | notifications | 内部/Phase2 |

---

### `ai` 云函数（Phase 3）

| action | 入参 | 出参 | 读 | 写 | 前端 |
|--------|------|------|----|----|------|
| `parseProfile` | `{ text, activityContext }` | `ProfileParseResult` | user_profiles | ai_jobs | `parseProfile` |
| `generateIcebreakers` | `{ userId }` | `IcebreakerResult` | user_profiles | ai_jobs | `getIcebreakers` |
| `enhanceMatchReason` | `{ userId }` | `MatchReasonResult` | matches, profiles | ai_jobs, matches | `enhanceMatchReason` |

---

## 三、状态机设计

### 3.1 MeetupStatus

| 状态 | 含义 | 终态 |
|------|------|------|
| pending | 待对方确认 | 否 |
| accepted | 已同意 | 否 |
| rejected | 已拒绝 | **是** |
| rescheduled | 已改期待确认 | 否 |
| finding | 找人中 | 否 |
| met | 已碰面 | **是** |
| missed | 未碰面 | **是** |
| cancelled | 已取消 | **是** |
| expired | 已过期 | **是** |

**允许流转（核心）：**
```
pending → accepted | rejected | cancelled | expired | rescheduled
rescheduled → accepted | rejected | cancelled | expired
accepted → finding | cancelled | expired
finding → met | missed | cancelled
(met/rejected/cancelled/missed/expired) → 禁止业务写操作
```

**副作用矩阵：**

| 转换 | 更新集合 | notifications | follow_ups |
|------|----------|---------------|------------|
| → pending | meetups, contacts(meetup_sent) | 对方 pending | 否 |
| → accepted | meetups, contacts(meetup_confirmed) | 发起方 accepted | 否 |
| → finding | meetups, contacts(finding) | 可选 | 否 |
| → met | meetups, contacts(met), 取消同 peer 其他活跃约见 | 否 | 否（saveMemo 时创建） |
| → missed | meetups | 可选 | 否 |
| saveMemo 后 | memos, contacts(follow_pending) | 否 | **创建 todo** |

---

### 3.2 ContactStatus

| 状态 | 触发动作 |
|------|----------|
| unknown | 初始 / 扫码认识 |
| favorited | favoriteUser |
| meetup_sent | createMeetupCard（发起方） |
| meetup_confirmed | respondMeetup accept（双方视角更新） |
| finding | startFinding |
| met | confirmMet |
| follow_pending | saveMemo |
| progressing | markProgressing / updateContactStatus |
| deal_closed | markDealClosed |
| no_need | markNoNeed |

**同步规则：** contact.status 为 CRM 主状态；follow_ups.status 独立但 saveMemo / markDealClosed 需联动更新 `contacts.nextAction`、`followUpAt`

---

### 3.3 FollowUpStatus

| 状态 | 含义 |
|------|------|
| todo | 待跟进 |
| done | 已完成单次跟进 |
| postponed | 已改期 |
| progressing | 推进中 |
| closed | 已成交关闭 |

**流转：** `todo → done | postponed | progressing`；`progressing → closed | done`；`postponed → todo`

**与 contact 联动：** `progressing` ↔ contact.progressing；`closed` ↔ contact.deal_closed；saveMemo 创建 `todo` 并将 contact → `follow_pending`

---

## 四、CloudBase 权限设计

| 集合 | 客户端 | 云函数 | 说明 |
|------|--------|--------|------|
| users | **禁止** | 读写 | 含 openid/quota |
| user_profiles | **禁止写** | 读写 | 读经云函数裁剪 |
| activities | **只读** | 读写 | 活动元数据 |
| activity_members | 禁止 | 读写 | |
| matches | 禁止 | 读 | 按 viewer 过滤 |
| meetups | 禁止 | 读写 | 参与方校验 |
| meeting_points | **只读** | 读写 | |
| memos | 禁止 | 读写 | |
| contacts | 禁止 | 读写 | owner 校验 |
| follow_ups | 禁止 | 读写 | owner 校验 |
| scan_codes | **禁止** | 读 | 防枚举 |
| notifications | 禁止 | 读写 | 仅本人 openid |
| ai_jobs | 禁止 | 读写 | |

**openid 校验模板（云函数）：**
1. `const { OPENID } = cloud.getWXContext()`
2. 无 OPENID → `AUTH_UNAUTHORIZED`
3. 查 `users` where openid；不存在则 login 时创建
4. 凡涉及 meetup/contact：校验 `ownerOpenid === OPENID` 或 meetup 参与方

**scan_codes 防越权：** 不暴露全表；解析时校验 code 归属 activity + 用户是否为 meetup 参与方

---

## 五、前端 Service 接 CloudBase

### 5.1 环境开关（扩展 [`config.ts`](d:\code\hepai SaaS\hepai-web\src\services\config.ts)）

```ts
export const apiConfig = {
  mockMode: envBool(VITE_MOCK_MODE, true),
  cloudbaseEnabled: envBool(VITE_CLOUDBASE_ENABLED, false),
  mockFallback: envBool(VITE_MOCK_FALLBACK, true),
}
```

**路由逻辑（[`request.ts`](d:\code\hepai SaaS\hepai-web\src\services\request.ts)）：**
1. `mockMode === true` → 现有 `runMock(handler)`
2. `mockMode === false && wx.cloud` → `cloudbaseClient.callFunction(name, action, payload)`
3. `mockMode === false && !wx.cloud`（H5 预览）→ `mockFallback ? runMock : fail`
4. 保留 HTTP 路径作为 CloudBase 不可用时的 dev 回退（可选，Phase 1 可移除）

### 5.2 新增 [`src/services/cloudbaseClient.ts`](d:\code\hepai SaaS\hepai-web\src\services\cloudbaseClient.ts)

```ts
// 职责
callCloudFunction<T>(name, action, payload?): Promise<ApiResponse<T>>
// - 包装 wx.cloud.callFunction
// - 解析 result 为 ApiResponse
// - 错误 → HttpClientError 同构
// - 可选 onLoading 回调
// - 401 清本地 session（对齐 getAuthToken 移除）
```

### 5.3 Service 改造模式（以 meetup 为例）

`mockAdapter(fn, delay, { cloud: { name: 'meetup', action: 'createMeetupCard' }, payload })`

或 `request.ts` 新增 `RequestOptions.cloud?: { name, action }`，与现有 `http` 互斥。

**完整映射表（mockMode=false → 云函数）：**

| Service 方法 | 云函数 | action |
|--------------|--------|--------|
| login | auth | login |
| getCurrentUser | auth | getCurrentUser |
| updateProfile | auth | updateProfile |
| joinActivity | auth | joinActivity |
| completeOnboarding | auth | completeOnboarding |
| confirmProfile | auth | confirmProfile |
| getActivities | activity | getActivities |
| switchActivity | activity | switchCurrentActivity |
| getActivityDetail | activity | getActivityDetail |
| getRecommendations | match | getRecommendations |
| getUserDetail | match | getUserDetail |
| favoriteUser / unfavoriteUser / exchangeCard | match | 同名 |
| getQuota | match | getQuota |
| getIcebreakers | match 或 ai | getIcebreakers / generateIcebreakers |
| createMeetupCard … setOpeningTopic | meetup | 同名或 respondMeetup |
| getContacts … createFollowUp | crm | 同名 |
| resolveScanResult | scan | resolveScanResult |
| getSubscribeStatus | notification | getSubscribeStatus |
| parseProfile / enhanceMatchReason | ai | 同名 |

**页面层：** 仍只调 `useAppActions()`，不改页面。

---

## 六、CloudBase MVP 三阶段

### Phase 1 — 最小真实后端（优先开发）

**集合（先做 8 个）：** `users`, `user_profiles`, `activities`, `activity_members`, `meetups`, `meeting_points`, `contacts`, `follow_ups`, `memos`

**云函数（先做 5 个）：** `auth`, `activity`, `match`（无 AI）, `meetup`, `crm`

**闭环能力：** 微信登录 → 入驻写 profile → 活动 → 推荐列表（规则排序）→ 发约见 → 同意/拒绝 → 找人 → 确认碰面 → 备忘 → CRM 列表/详情

**继续 Mock：** AI 解析/破冰/理由、订阅消息、扫码、企业/主办方、通知发送、ai_jobs

### Phase 2 — 微信能力

集合 + `scan_codes`, `notifications`；云函数 `scan`, `notification`；订阅消息模板

### Phase 3 — AI 能力

`ai` 云函数 + `ai_jobs`；对接云托管或外部 AI；fallback 模板与现 `aiService` 一致

---

## 七、交付清单（本阶段产出）

| # | 内容 | 状态 |
|---|------|------|
| 1 | 13 集合设计 | 见第一节 |
| 2 | 字段说明 + 索引 + 关联 | 见各集合表 |
| 3 | 示例 JSON | users/meetups 等已给 |
| 4 | 7 组云函数 + action | 见第二节 |
| 5 | 状态机 | 见第三节 |
| 6 | 权限模型 | 见第四节 |
| 7 | 前端 Service 接入 | 见第五节 |
| 8 | MVP 三阶段 | 见第六节 |
| 9 | Phase 1 先做集合 | users, user_profiles, activities, activity_members, meetups, meeting_points, contacts, follow_ups, memos |
| 10 | Phase 1 先做云函数 | auth, activity, match, meetup, crm |
| 11 | 继续 Mock | AI、scan、notification、企业端 |
| 12 | 可否进入 Phase 1 开发 | **可以** — 前端 domain/Service/契约已就绪，按本设计实现云函数即可 |

---

## 八、建议的下一步（Phase 1 开发顺序，仍不写代码）

1. 在云开发控制台创建 9 个集合 + 索引
2. 导入 seed（对齐 [`mock.ts`](d:\code\hepai SaaS\hepai-web\src\data\mock.ts) 的 act1/u0/m1）
3. 实现 `auth.login` + `users` upsert
4. 实现 `meetup` 全 action + 状态机校验模块（共享 lib）
5. 实现 `crm.saveMemo` 联动 contacts/follow_ups
6. 前端加 `cloudbaseClient.ts` + `VITE_CLOUDBASE_ENABLED` 单开关验证
7. 小程序端 `wx.cloud.init`；H5 保持 mockMode

**本阶段约束：** 不修改 hepai-web 代码、不创建云函数目录、不建库 — 仅本文档为交付物。正式文档建议落地路径：[`acceptance/backend/cloudbase-design.md`](d:\code\hepai SaaS\hepai-web\acceptance\backend\cloudbase-design.md)（用户确认计划后可写入）。
