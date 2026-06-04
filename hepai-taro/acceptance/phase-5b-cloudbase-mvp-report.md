# Phase 5B / 6A：Taro CloudBase MVP 验收报告

> 文档类型：验收整理（仅文档，不含代码变更）  
> 项目：`hepai-taro` + `miniprogram/cloudfunctions`  
> 环境 ID（开发）：`cloud1-d5gfbsqj2a99aaf8a`  
> 状态：**最小真实业务闭环已测试通过，并已 git 保存**

---

## 1. 当前完成状态

| 阶段 | 内容 | 状态 |
|------|------|------|
| Phase 5A | 登录流程守卫、`auth.login` 写 `users`、云函数返回值修复 | 已完成 |
| Phase 5B | auth / activity / match / meetup / crm 最小真实读写闭环 | 已完成 |
| Phase 6A | 本验收文档整理 | 本文档 |

**明确未纳入本 MVP：**

- AI 云函数（`ai`：parseProfile、icebreakers 等）
- 扫码（`scan`）
- 订阅消息（`notification`）
- 手机号授权（规划 Phase 5D）
- 企业端
- UI 改版

---

## 2. 已接入的云函数

云函数源码目录：`miniprogram/cloudfunctions/`（`hepai-taro` 通过 junction 指向同一目录部署）。

### 2.1 `auth`

| action | 说明 | 依赖 |
|--------|------|------|
| `login` | 微信 OPENID 登录；`users` add/update | **自包含**（不依赖 vendored `hepai-common`） |
| `getCurrentUser` | 按 OPENID 查当前用户 | 同上 |
| `completeOnboarding` | 入驻；写 `user_profiles` + `users.onboardingDone` | 同上 |
| `confirmProfile` | 画像确认；写 `user_profiles` + `users.profileConfirmed` | 同上 |

未接入：`joinActivity`、`updateProfile`、`logout`（前端路由存在，本 MVP 未走云）。

### 2.2 `activity`

| action | 说明 |
|--------|------|
| `getActivities` | 活动列表；无数据时 seed 兜底 |
| `getCurrentActivity` | 当前活动（对应 HTTP `GET /activities/current`） |
| `getActivityDetail` | 活动详情 |
| `switchCurrentActivity` | 切换活动（MVP 可选） |

依赖：`hepai-common`（需 `npm run vendor:cloudfunctions`）。

### 2.3 `match`

| action | 说明 |
|--------|------|
| `getRecommendations` | 推荐列表；无 `matches` 时从 `user_profiles` 兜底 |
| `getUserDetail` | 名片详情 |
| `getQuota` | 约见配额 |
| `favoriteUser` / `unfavoriteUser` / `exchangeCard` | 已实现，MVP 主路径可不测 |
| `getIcebreakers` | 本地模板，非真实 AI |

### 2.4 `meetup`

| action | 说明 |
|--------|------|
| `createMeetupCard` | 创建 `meetups` |
| `getMeetupInbox` | 收件箱 |
| `getMeetupDetail` | 约见详情 |
| `respondMeetup` | 同意/拒绝约见 |
| `startFinding` | 进入找人 |
| `confirmMet` | 确认碰面 |
| `getMeetingPoints` | 会合点列表 |
| 其他 | `rescheduleMeetup`、`markMissed`、`cancelMeetup` 等已实现 |

### 2.5 `crm`

| action | 说明 |
|--------|------|
| `getContacts` | CRM 列表 |
| `getContactDetail` | 人脉详情 |
| `saveMemo` | 商业备忘；写 `memos` / `contacts` / `follow_ups` |
| `getFollowUps` | 跟进列表 |
| `updateFollowUp` | 更新跟进 |
| `updateContactStatus` | 更新联系人状态 |
| `markProgressing` / `markDealClosed` / `markNoNeed` | CRM 状态快捷操作 |

---

## 3. 已创建 / 使用的数据库集合

| 集合 | 用途 | Seed 导入建议 |
|------|------|----------------|
| `users` | 登录用户（**真实 OPENID，勿用 seed 覆盖**） | 不导入 `users.json` |
| `user_profiles` | 活动维度画像（入驻/确认/嘉宾） | `seed-import/user_profiles.json` |
| `activities` | 活动元数据 | `seed-import/activities.json` |
| `activity_members` | 活动成员关系 | `seed-import/activity_members.json` |
| `matches` | 推荐规则（可选） | `seed-import/matches.json` |
| `meeting_points` | 会合点 | `seed-import/meeting_points.json` |
| `meetups` | 约见记录（可 seed + 运行时创建） | `seed-import/meetups.json` |
| `contacts` | CRM 联系人 | `seed-import/contacts.json` |
| `follow_ups` | 跟进任务 | `seed-import/follow_ups.json` |
| `memos` | 商业备忘 | 无 seed；由 `saveMemo` 写入 |

**Seed 导入说明：**

- 源数据：`miniprogram/cloudbase/seed/*.json`（JSON 数组，保留不动）
- 控制台导入用：`miniprogram/cloudbase/seed-import/*.json`（**.json 后缀，内容为 JSON Lines**）
- 生成命令：`cd hepai-taro && npm run seed:jsonl`

---

## 4. 已跑通的真实闭环

以下路径在 **`mockMode=false` + `cloudbaseEnabled=true`** 下已验收：

1. **微信一键登录** → `auth` / `login` → `users` 新增 OPENID 记录  
2. **入驻（onboarding）** → `completeOnboarding` → `user_profiles` + `onboardingDone`  
3. **画像确认（profile-confirm）** → `confirmProfile` → `profileConfirmed`  
4. **首页（home）** → 活动 / 推荐 / 统计（hydrate 拉取）  
5. **匹配（match）** → `getRecommendations`  
6. **名片详情（card-detail）** → `getUserDetail`  
7. **发起约见（meetup-send）** → `createMeetupCard`  
8. **收件箱（inbox）** → `getMeetupInbox` → `respondMeetup`  
9. **约见详情（meetup-detail）**  
10. **找人（find-mode）** → `startFinding`  
11. **确认碰面** → `confirmMet`  
12. **商业备忘（memo）** → `saveMemo`  
13. **CRM / 人脉详情（contact-detail）** → `getContacts` / `getContactDetail`  

---

## 5. 哪些是真实 CloudBase

当 `mockMode=false` 且微信开发者工具已初始化 `wx.cloud` 时，下列请求走 **`wx.cloud.callFunction`**（见 `src/services/cloudbaseClient.ts`、`src/services/cloudRoutes.ts`）：

| 模块 | 真实云路径（示例） |
|------|-------------------|
| 登录 | `auth` → `login` |
| 会话 | `auth` → `getCurrentUser` |
| 入驻 / 画像 | `auth` → `completeOnboarding` / `confirmProfile` |
| 活动 | `activity` → `getActivities` / `getCurrentActivity` |
| 匹配 | `match` → `getRecommendations` / `getUserDetail` / `getQuota` |
| 约见 | `meetup` → `createMeetupCard`、inbox、detail、respond、finding、met 等 |
| CRM | `crm` → `getContacts`、`getContactDetail`、`saveMemo`、`updateFollowUp` 等 |

启动时 **`AuthBoot`**（`src/hooks/useHydrateApp.ts`）在 Cloud 模式下会先 `getCurrentUser`，成功后再 `hydrateApp` 批量同步。

---

## 6. 哪些仍是 mock / fallback

### 6.1 纯本地演示模式

`config/index.ts` 默认 `TARO_APP_MOCK_MODE: true`、`TARO_APP_CLOUDBASE_ENABLED: false`。  
使用未合并 dev/prod 的构建时，**全程本地 mock**，不调云函数。

### 6.2 Cloud 模式下的 mockFallback

`config/dev.ts` / `config/prod.ts` 中 **`TARO_APP_MOCK_FALLBACK: true`**：

- 云函数调用失败时，**读操作**可能回退本地 seed 数据；**写操作**在 `allowMockFallback: false` 的路径（如 `login`）不会静默假成功。
- Console 会打印：`[cloud error] <fn> <action> <msg> <code>`，以及 `[auth debug] runCloud failed -> mockFallback`。

### 6.3 仍走本地 / 未接云的能力

| 能力 | 说明 |
|------|------|
| AI 解析画像 | `ai` 云函数未接入；onboarding 内 `parseProfile` 仍为本地/mock |
| 扫码 | `scan` 未接入 |
| 订阅消息 | `notification` 未接入 |
| 破冰话题 | `getIcebreakers` 返回模板，非 LLM |
| HTTP API | `apiBaseUrl` 本地占位，MVP 未走 HTTP 网关 |
| 部分 auth 接口 | `joinActivity`、`updateProfile` 等未在 `auth/index.js` 暴露 |

### 6.4 云侧 seed 兜底

- `activity`：库内无活动时返回内置 `SEED_ACTIVITY`（message 标明 seed）。
- `match`：无 `matches` 记录时从 `user_profiles` 生成推荐（日志：`seed fallback from user_profiles`）。

---

## 7. 当前部署步骤

### 7.1 一次性 / 变更 common 后

```bash
cd hepai-taro
npm run vendor:cloudfunctions
```

（仅改 `auth` 且未改 common 时可用 `npm run vendor:cloudfunctions:auth`，但 **auth 不读 hepai-common**；activity/match/meetup/crm 必须 vendor。）

### 7.2 云函数部署（微信开发者工具）

对 **`auth`、`activity`、`match`、`meetup`、`crm`** 分别：

右键云函数目录 → **上传并部署：所有文件**  

**不要**单独使用「云端安装依赖」（会冲掉本地 `node_modules/hepai-common`）。

`auth` 需在 `miniprogram/cloudfunctions/auth` 下保留 `wx-server-sdk`；`hepai-common` 为 file 依赖，靠 vendor 脚本打入 `node_modules`。

### 7.3 数据库 Seed（可选）

```bash
cd hepai-taro
npm run seed:jsonl
```

在 CloudBase 控制台 → 各集合 → 导入 → 选择 **`miniprogram/cloudbase/seed-import/<集合名>.json`**（JSON Lines 内容，**.json 后缀**）。

**不要导入 `users` 相关 seed。**

### 7.4 小程序构建

```bash
cd hepai-taro
npm run build:weapp:cloud
```

说明：

- `build:weapp:cloud` → `NODE_ENV=development` → 合并 `config/dev.ts`（`mockMode=false`，Cloud 开启）。
- `build:weapp` → `NODE_ENV=production` → 合并 `config/prod.ts`（当前仓库亦为 Cloud 配置，但以团队约定 **验收 Cloud 请用 `build:weapp:cloud`**）。

### 7.5 开发者工具

1. 打开 `hepai-taro/dist`  
2. 确认云开发环境 ID 与 `TARO_APP_CLOUDBASE_ENV_ID` 一致  
3. **清缓存**（尤其 `hepai-app-state-v1`、`hepai-cloud-login-session`）后再测登录  

---

## 8. 当前测试路径

### 8.1 真实 Cloud 全链路（推荐）

1. 执行 7.1～7.4  
2. 清缓存 → 编译  
3. 登录页 → **微信一键登录**（Console 应先出现 `action: login`）  
4. 入驻 → 画像确认 → 首页  
5. 匹配 → 名片 → 发起约见  
6. 收件箱同意 → 约见详情 → 找人 → 确认碰面  
7. 备忘 → CRM → 人脉详情  
8. 云开发控制台核对：`users`、`meetups`、`memos`、`contacts` 等有新记录  

### 8.2 本地演示模式

使用 `mockMode=true` 的构建（默认 `config/index.ts`），无需部署云函数，走本地 reducer + mock 数据。

### 8.3 调试日志关键字

- `[auth debug]`、`[cloud debug]` — 前端分支与 callFunction  
- `[cloud error]` — 云失败且可能 mockFallback  
- `[auth login]` — auth 云函数登录写库  

---

## 9. 已知问题

| 问题 | 影响 | 备注 |
|------|------|------|
| 云函数返回 `undefined` 曾导致 runtime 崩溃 | 高 | 已通过 `createMain` / `auth` 全分支 `return` 修复 |
| `document.set` 因 `_id`/undefined 报错 | 高 | login 改为 `add`/`update` + `cleanForDb` |
| 持久化 mock 状态导致跳过 login | 中 | Cloud 模式 `prepareLoadedState` + `AuthBoot` 守卫 |
| CloudBase 导入只接受 `.json`/`.csv` 后缀 | 低 | 使用 `seed-import/*.json`（JSON Lines 内容） |
| 真实用户 `_id` 与 seed `u0`/`matches.viewerId` 不一致 | 中 | 推荐走 `user_profiles` 兜底，非 u0 matches |
| `mockFallback=true` 可能掩盖云错误 | 中 | 看 `[cloud error]`；关键写路径已禁用 fallback |
| `auth` 与其余函数 common 双轨 | 低 | auth 自包含；改 common 后记得 vendor 其他函数 |
| 临时 debug 日志较多 | 低 | 后续可删 `authDebug.ts` 等 |

---

## 10. 下一阶段建议

| 优先级 | 方向 | 说明 |
|--------|------|------|
| P0 | Phase 5D 手机号授权 | 业务稳定后再接 |
| P1 | 关闭或收紧 `mockFallback` | 预发/生产显式失败，避免静默演示数据 |
| P1 | 补齐 `auth`：`joinActivity`、`updateProfile` | 与前端路由对齐 |
| P2 | 接入 `ai`（仅 parseProfile） | 仍可不接 icebreaker LLM |
| P2 | 清理临时 `[auth debug]` 日志 | 减噪 |
| P3 | `scan` / `notification` | 非 MVP 范围 |
| P3 | CI 文档化 | `vendor` + `build:weapp:cloud` + 部署检查清单 |

---

## 附录：关键路径索引

| 类别 | 路径 |
|------|------|
| 前端配置 | `hepai-taro/config/dev.ts`、`src/services/config.ts` |
| 云路由 | `hepai-taro/src/services/cloudRoutes.ts` |
| 登录守卫 | `hepai-taro/src/utils/cloudAuthSession.ts`、`cloudAuthGuard.ts` |
| 云函数 auth | `miniprogram/cloudfunctions/auth/index.js` |
| 公共库 | `miniprogram/cloudfunctions/common/` |
| Seed 转换 | `miniprogram/cloudbase/scripts/convert-seed-to-jsonl.mjs` |
| 控制台导入 | `miniprogram/cloudbase/seed-import/` |

---

*文档版本：Phase 6A 验收整理 · 与 Phase 5B CloudBase MVP 测试结论一致*
