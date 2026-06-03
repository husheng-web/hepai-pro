# hepai-web Web Phase 2 — CloudBase 接入技术预研（Phase 2A）

**文档版本：** Phase 2A（预研，不改大代码）  
**前置：** [Web Phase 1 已上线](../web-phase-1-release.md) · [CloudBase 设计](./cloudbase-design.md) · [国内部署方案](./web-deploy-china.md)  
**目标：** 让 **hepai-web 网页版** 逐步连接真实 CloudBase，**非** Taro / 非旧 miniprogram UI 联调

---

## 1. 当前接 CloudBase 现状

### 1.1 相关文件职责

| 文件 | 现状 |
|------|------|
| `src/services/cloudbaseClient.ts` | 仅封装 **`window.wx.cloud.callFunction`**；无 `@cloudbase/js-sdk` |
| `src/services/cloudRoutes.ts` | 完整 HTTP path → `{ name, action, payload }` 映射（与云函数 action 对齐） |
| `src/services/request.ts` | 路由：`mockMode` → `runMock`；否则 `cloudbaseEnabled && hasWxCloud()` → `runCloud`；否则 `runHttp` 或 mock fallback |
| `src/services/config.ts` | `mockMode` / `cloudbaseEnabled` / `mockFallback` / `apiBaseUrl`；**无** `VITE_CLOUDBASE_ENV_ID` |
| `.env.example` | 注释提到 Web SDK，未启用 |
| `.env.production.example` | Phase 1 为 mock；Phase 2 块为注释占位 |

### 1.2 五个关键问题

#### Q1：`cloudbaseClient` 是否只依赖 `wx.cloud`？

**是。** `hasWxCloud()` 检测 `window.wx?.cloud?.callFunction`；`callCloudFunction` 仅调用该 API。浏览器 H5 **没有** `wx` 对象。

#### Q2：浏览器 H5 能否直接调用 CloudBase？

**当前代码不能。** 需要新增 **CloudBase Web SDK**（`@cloudbase/js-sdk`）或 **云函数 HTTP 访问服务**。

Web SDK 典型用法：

```ts
import cloudbase from '@cloudbase/js-sdk'
const app = cloudbase.init({ env: 'cloud1-xxx' })
await app.auth().signInAnonymously()
await app.callFunction({ name: 'meetup', data: { action: 'getMeetupInbox', payload: {} } })
```

#### Q3：`mockMode=false` 时实际走哪里？

`request.ts` 决策树：

```
mockMode === true
  └─ runMock（纯本地 handler + LocalStorage）

mockMode === false && options.http 存在
  ├─ cloudbaseEnabled && hasWxCloud()
  │    └─ runCloud → cloudRoutes → callCloudFunction（仅小程序 web-view 等）
  ├─ cloudbaseEnabled && !hasWxCloud() && mockFallback
  │    └─ runMock（线上 Phase 1 常见路径：发 HTTP 意图 → 实际仍 mock）
  └─ else runHttp → VITE_API_BASE_URL（默认 localhost:3000，线上通常失败）
       └─ 失败且 mockFallback → runMock
```

**线上 hepai-web（浏览器）：** 若 `VITE_MOCK_MODE=false`、`VITE_CLOUDBASE_ENABLED=true`，因无 `wx.cloud`，在 `mockFallback=true` 时 **仍回退 mock**；若 `mockFallback=false` 则走 HTTP 失败。

#### Q4：`VITE_CLOUDBASE_ENABLED` 是否真正生效？

**逻辑上已接入 `request.ts`，但对浏览器 H5  practically 不生效**——因为 `useCloud` 条件为 `cloudbaseEnabled && hasWxCloud()`，H5 永远 `hasWxCloud() === false`，不会进入 `runCloud`。

除非：嵌入带 `wx.cloud` 的 web-view（非当前部署形态）。

#### Q5：H5 没有 `wx.cloud` 时为什么会 fallback mock？

见 `request.ts` L161–164、L167–168：

```ts
if (apiConfig.cloudbaseEnabled && !hasWxCloud() && apiConfig.mockFallback) {
  return runMock(handler, options)
}
```

设计意图：CloudBase 不可用时保持演示可用。**副作用：** 开启 `cloudbaseEnabled` 但未接 Web SDK 时，**误以为已接云，实际仍是 mock**。

---

## 2. Web Phase 2 推荐方案

### 2.1 方案对比

| 维度 | **A：CloudBase Web SDK** | **B：云函数 HTTP 访问服务** |
|------|--------------------------|------------------------------|
| **改造成本** | 中：新增 SDK 包 + `cloudbaseWebClient.ts` + 改 `request.ts` 判断 | 中–高：每函数开 HTTP 或建统一 `api` 网关 + CORS + 鉴权头 |
| **与 cloudRoutes 兼容** | **高** — 仍 `{ name, action, payload }`，`runCloud` 换实现即可 | 中 — 可复用 path 映射，但需 HTTP 基址与网关层 |
| **登录鉴权** | **官方** `auth.signInAnonymously()` / 自定义登录，token 随 callFunction 带上 | 需自管 Bearer token 或 API Key，云函数内校验 |
| **CORS / 安全域名** | 需在 CloudBase 控制台配置 **Web 安全域名**（静态托管域名） | 同样需 CORS；HTTP 触发 URL 暴露面更大 |
| **可维护性** | **与云函数、静态托管同控制台**，长期推荐 | 适合调试、第三方回调；生产需额外网关治理 |
| **与小程序后端复用** | **同一套云函数 action**，仅身份层扩展 | 同一套，但 HTTP 与 callFunction 双入口需维护 |

### 2.2 推荐结论

**主方案：A（CloudBase Web SDK）**

- 与现有 `cloudRoutes.ts` + 云函数 `{ action, payload }` **最对齐**
- 与 Phase 1 静态托管 **同账号同环境**
- Phase 2B 只需换 `callCloudFunction` 实现，不必重写 Service 层 HTTP 路径

**辅助：B（HTTP）** 仅作运维调试（curl/Postman）或 Phase 3 开放 API，**不作为 Phase 2 首选**。

---

## 3. 登录鉴权方案

### 3.1 当前云函数身份逻辑

**文件：** `miniprogram/cloudfunctions/common/auth.js`（hepai-common）

```js
function getOpenId() {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) throw new AppError('未授权，请先登录', 'AUTH_UNAUTHORIZED')
  return OPENID
}
```

- **仅使用** `cloud.getWXContext().OPENID`
- `requireUser()` → 按 `openid` 查 `users`；无用户时尝试绑定 seed **`u0`**（`u0.openid` 为空时写入当前 OPENID）
- **Web SDK 匿名/自定义登录** 下 `OPENID` **通常为空** → 所有需 `requireUser()` 的云函数会 **AUTH_UNAUTHORIZED**

**结论：** 不接身份改造，Web 端 **无法** 调用任何需登录的云函数。

### 3.2 Web 端如何识别用户

| 来源 | 字段 | 适用 |
|------|------|------|
| 小程序 | `OPENID` | 已有 |
| Web SDK 匿名/登录 | `cloud.getWXContext().UID` 或 Auth `uid` | Phase 2 需新增 |
| HTTP Bearer | 自解析 JWT / accessToken | 方案 B |

CloudBase 文档：Web 客户端登录后，云函数内可通过 **Auth 上下文** 或 **UID** 识别调用方，**不能**假设 `OPENID` 存在。

### 3.3 是否可先 anonymous → u0

**可以，且推荐作为 Phase 2B/2C 第一版：**

1. 前端 `app.auth().signInAnonymously()`
2. 云函数 `login` 扩展：若无 `OPENID`，读 `UID`（或 `CUSTOM_USER_ID`）
3. 查 `users`  by `webUid === UID`；若无且 `u0.webUid` 空，则绑定 **u0**
4. 演示环境单用户；多访客需独立 seed 或正式登录

### 3.4 是否需改 `users` 表

**建议最小扩展（Phase 2）：**

| 字段 | 说明 |
|------|------|
| `webUid` | string，可选，CloudBase Auth uid，**唯一索引** |
| `openid` | 保留，小程序用 |

不必删除 `openid`；`getCallerId()` 统一为：`OPENID || webUid` 查用户。

### 3.5 四种登录方案对比

| 方案 | 说明 | 适合阶段 |
|------|------|----------|
| **1. 匿名演示登录** | Web SDK `signInAnonymously` + 绑定 u0 | **Phase 2B/2C 首选** |
| 2. 手机号 / 邮箱 | CloudBase Auth 自定义登录 | Phase 3 正式产品 |
| 3. 微信扫码 | 开放平台网站应用 + OAuth | Phase 3，成本高 |
| 4. Mock 登录 + 只读云数据 | 前端仍 mock 登录，部分 GET 无鉴权云函数 | **不安全**，不推荐（无法做 owner 校验） |

### 3.6 推荐登录方案（当前阶段）

**方案 1：匿名演示登录 + u0 绑定**

- 与现有 seed（`u0.openid: ""`）对称，改为 `u0.webUid: ""` 待首次绑定
- 改动面可控：`auth.js` + `auth.login` + 前端 `cloudbaseWebClient` 初始化时 signIn
- 作品集可说明：「演示环境单用户；生产将换微信/手机号登录」

---

## 4. CloudBase 后端准备检查

### 4.1 仓库内已有资源

| 资源 | 路径 | 状态 |
|------|------|------|
| 集合定义 | `miniprogram/cloudbase/schema/collections.json` | ✅ 13 集合 |
| 索引 | `miniprogram/cloudbase/indexes.json` | ✅ |
| Seed | `miniprogram/cloudbase/seed/*.json` | ✅ 10 文件（无 memos.json，可空表） |
| 云函数 auth | `miniprogram/cloudfunctions/auth/` | ✅ |
| 云函数 activity | `miniprogram/cloudfunctions/activity/` | ✅ |
| 云函数 match | `miniprogram/cloudfunctions/match/` | ✅ |
| 云函数 meetup | `miniprogram/cloudfunctions/meetup/` | ✅ |
| 云函数 crm | `miniprogram/cloudfunctions/crm/` | ✅ |
| 共享包 | `miniprogram/cloudfunctions/common/`（hepai-common） | ✅ |

**控制台是否已建库/部署：** 需人工确认（Phase 1 仅静态托管，**后端可能尚未导入**）。

### 4.2 Phase 2 需先建的集合（10 个）

与 Phase 1 设计一致，**先建读写会用到的：**

1. `activities`  
2. `users`  
3. `user_profiles`  
4. `activity_members`  
5. `matches`  
6. `meetups`  
7. `meeting_points`  
8. `contacts`  
9. `follow_ups`  
10. `memos`（可先空）

**可暂不建：** `scan_codes`、`notifications`、`ai_jobs`

### 4.3 需导入的 seed（顺序）

1. `activities.json`  
2. `users.json`  
3. `user_profiles.json`  
4. `activity_members.json`  
5. `meeting_points.json`  
6. `matches.json`  
7. `meetups.json`  
8. `contacts.json`  
9. `follow_ups.json`  

**跳过：** `scan_codes.json`（Phase 2 不做扫码）

### 4.4 需先部署的云函数（5 个）

| 顺序 | 函数 | Phase 2B | Phase 2C |
|------|------|----------|----------|
| 1 | `common`（本地 npm，不部署） | — | — |
| 2 | **auth** | 读身份 | login / onboarding / confirm |
| 3 | **activity** | getActivities | — |
| 4 | **match** | getRecommendations / getUserDetail | — |
| 5 | **meetup** | getMeetupInbox | create / respond / finding / met |
| 6 | **crm** | getContacts | saveMemo / updateContact / followUp |

**不部署：** `scan`、`notification`、`ai`

### 4.5 继续 Mock 的功能

| 模块 | Phase 2B | Phase 2C |
|------|----------|----------|
| AI 破冰 / 画像 / 匹配理由 | Mock | Mock |
| 扫码 | Mock | Mock |
| 订阅消息 | Mock | Mock |
| 企业 / 主办方 | Mock | Mock |
| getIcebreakers | Mock 模板 | Mock |
| Express `:3000` stub | 不用 | 不用 |

---

## 5. Seed 与 mock 数据一致性

| 实体 | mock（`src/data/mock.ts`） | seed | 对齐 |
|------|---------------------------|------|------|
| 当前用户 | u0 李明 | users/u0 | ✅ |
| 活动 | act1 IXDC2026 | activities/act1 | ✅ |
| 约见 | m1–m4 | meetups.json | ✅ |
| 会合点 | p1–p3 | meeting_points.json | ✅ |
| 联系人 | c1–c5… | contacts.json | ✅ 主流程足够 |
| 头像 URL | `/assets/figma/...` 本地路径 | seed 多为空或占位 | ⚠️ 云返回需 mapper 补默认 avatar 或继续用前端 assets |

**风险：** 云函数返回的用户卡片若无 `avatar`，UI 需 fallback（现有组件大多有占位）。

---

## 6. Phase 2 最小接入顺序

### Phase 2A — 技术预研（本阶段）

- ✅ 本文档
- 控制台：确认环境 ID、规划 Web 安全域名
- **不改** 业务代码

### Phase 2B — 真实读取（建议编码范围）

| 云函数 | action | 前端 Service |
|--------|--------|--------------|
| activity | `getActivities` | `activityService.getActivities` |
| match | `getRecommendations` | `matchService.getRecommendations` |
| match | `getUserDetail` | `matchService.getUserDetail` |
| meetup | `getMeetupInbox` | `meetupService.getMeetupInbox` |
| meetup | `getMeetupDetail` | `meetupService.getMeetupDetail`（可选同批） |
| crm | `getContacts` | `crmService.getContacts` |

**前置：** Web SDK 初始化 + 匿名登录 + `auth.js` UID 分支 + `serverSync` hydrate 验证。

**环境建议：**

```env
VITE_MOCK_MODE=false
VITE_CLOUDBASE_ENABLED=true
VITE_CLOUDBASE_ENV_ID=cloud1-xxx
VITE_MOCK_FALLBACK=true   # 读失败仍可演示
```

**可选特性开关：** `VITE_CLOUDBASE_READ_ONLY=true`（Phase 2B 仅读，写仍 mock）— 编码时再加。

### Phase 2C — 真实写入

| 云函数 | action |
|--------|--------|
| auth | `login`, `completeOnboarding`, `confirmProfile` |
| meetup | `createMeetupCard`, `respondMeetup`, `startFinding`, `confirmMet` |
| crm | `saveMemo`, `updateContactStatus`, `updateFollowUp` |

**建议：** 2C 使用 **独立云环境** 或 **写入前备份 seed**，避免污染演示库。

---

## 7. 风险检查

| # | 风险 | 说明 | 缓解 |
|---|------|------|------|
| 1 | 无 `wx.cloud` | 浏览器无法走现有 client | Web SDK + 改 `request.ts` 的 `hasWebCloud()` |
| 2 | OPENID vs Web UID | 云函数鉴权失败 | `getCallerId()` + `webUid` 字段 + login 绑定 u0 |
| 3 | 云函数权限 | 集合需「仅云函数可读写」 | 控制台权限与 design 一致 |
| 4 | Web 安全域名 | 未配置则 SDK 初始化/调用失败 | 添加静态托管域名 `*.tcloudbaseapp.com` 及自定义域 |
| 5 | seed 与 mock 不一致 | 列表数量/字段差异 | 2B 以 seed 为准；mapper 对齐 domain 类型 |
| 6 | 真实写入破坏演示 | 多人/多次写入改 seed 状态 | 独立 env；或 reset 脚本；2B 先只读 |
| 7 | mockFallback 误用 | 接云失败静默 mock，难以察觉 | 2B 开发期可设 `VITE_MOCK_FALLBACK=false` 测真链；生产演示保持 true |
| 8 | 双写问题 | `runCloud` 写成功后仍 `handler()` dispatch 本地 | 现有设计：HTTP/Cloud 写成功后再 dispatch 同步 UI；需 `onHttpSuccess` / sync 正确合并云数据 |
| 9 | HashRouter + 环境变量 | 构建时注入，改 env 需 rebuild 上传 | 文档化 CI 变量 |

---

## 8. Phase 2B/2C 需改的文件（编码清单，本阶段不实施）

### 8.1 前端（hepai-web）

| 文件 | 变更 |
|------|------|
| `package.json` | 增加 `@cloudbase/js-sdk` |
| `src/services/cloudbaseWebClient.ts` | **新增** — init(env)、signInAnonymous、callFunction |
| `src/services/cloudbaseClient.ts` | 统一入口：Web SDK 优先，wx.cloud 兜底 |
| `src/services/config.ts` | `VITE_CLOUDBASE_ENV_ID` |
| `src/services/request.ts` | `useCloud = cloudbaseEnabled && (hasWebCloud() \|\| hasCloudBaseWeb())` |
| `.env.production.example` | Phase 2 块取消注释并说明 |
| `src/main.tsx` 或 App 启动 | 可选：应用 boot 时 `initCloudBase()` |

**不必改：** 各 page 组件、UI、路由表（HashRouter 保持）。

### 8.2 后端（hepai-common + auth）

| 文件 | 变更 |
|------|------|
| `common/auth.js` | `getCallerId()`：`OPENID` → else `UID`；`getUserByWebUid` |
| `common/auth.js` | `requireUser()` 支持 webUid 绑定 u0 |
| `auth/index.js` | `login` 返回 auth 含 `webUid` / `userId` |
| `seed/users.json` | 可选增加 `"webUid": ""` 字段说明 |
| 部署 | 5 个云函数重新「上传并部署：云端安装依赖」 |

### 8.3 文档

| 文件 | 变更 |
|------|------|
| `acceptance/web-phase-1-release.md` | Phase 2 开始后更新状态 |
| `wenjian/启动和关闭项目.md` | 增加 Phase 2 本地联调说明 |

---

## 9. CloudBase 控制台手动配置清单

| # | 项 | 操作 |
|---|-----|------|
| 1 | 环境 | 确认与静态托管 **同一 envId** |
| 2 | 身份认证 | 开启 **匿名登录**（Phase 2B） |
| 3 | Web 安全域名 | 添加 `hepai-web-prod-....tcloudbaseapp.com` 及本地 `127.0.0.1:5173`（开发） |
| 4 | 数据库 | 创建 10 个集合 + 索引（见 §4.2） |
| 5 | Seed | 按 §4.3 导入 JSON |
| 6 | 云函数 | 部署 auth / activity / match / meetup / crm |
| 7 | 权限 | 业务集合 **仅云函数可读写** |
| 8 | 静态托管 | Phase 2 构建变量 `VITE_MOCK_MODE=false` 等，重新 build & 上传 dist |
| 9 | （可选） | 单独 **dev 云环境** 用于 2C 写入测试 |

---

## 10. 哪些功能继续 Mock（Phase 2 全阶段）

- AI：`parseProfile`、`getIcebreakers`、`enhanceMatchReason`
- 扫码：`scanService` 全系
- 通知：`notificationService`
- 企业 / 主办方页面
- `getQuota` 可先读云（match 云函数已有）或暂 mock — 建议 2B 一并接云

---

## 11. 是否建议正式进入 Phase 2B 编码？

**建议：可以，但须满足以下前置（约 0.5–1 天人工 + 1–2 天开发）：**

| 前置 | 必须 |
|------|------|
| CloudBase 控制台 seed + 5 云函数已部署 | ✅ |
| Web 安全域名 + 匿名登录已开 | ✅ |
| 团队确认 **方案 A（Web SDK）+ 方案 1（匿名绑定 u0）** | ✅ |
| `hepai-common` 身份改造方案评审通过 | ✅ |
| 演示环境接受 **只读先行（2B）再写入（2C）** | 推荐 |

**不建议：** 在未改 `auth.js` 前直接开 `VITE_CLOUDBASE_ENABLED=true` — 会全部 AUTH 失败或静默 mockFallback，与目标不符。

**Phase 2B 完成标准：**

- 线上 `#/home` 推荐列表来自 `match.getRecommendations`（Network 可见 callFunction）
- `#/inbox` 来自 `meetup.getMeetupInbox`
- 失败时 `mockFallback` 仍可演示
- 登录 toast 不再误导（可显示「已连接演示云环境」）

---

## 12. 相关文档

| 文档 | 用途 |
|------|------|
| [cloudbase-design.md](./cloudbase-design.md) | 集合 / 云函数 / 状态机 |
| [web-deploy-china.md](./web-deploy-china.md) | 静态托管与 Phase 2 环境变量 |
| [api-contract-next.md](./api-contract-next.md) | Service ↔ action 对照 |
| [web-phase-1-release.md](../web-phase-1-release.md) | 当前线上 Mock 版 |

---

## 附录：Phase 2B 联调检查命令（编码后使用）

```powershell
# 本地
cd "d:\code\hepai SaaS\hepai-web"
copy .env.production.example .env.production
# 编辑：VITE_MOCK_MODE=false, VITE_CLOUDBASE_ENABLED=true, VITE_CLOUDBASE_ENV_ID=...
npm run dev
# 打开 http://127.0.0.1:5173/#/login
```

云函数控制台测试（需模拟已登录上下文较困难，优先前端联调）：

```json
{ "action": "getActivities", "payload": {} }
```
