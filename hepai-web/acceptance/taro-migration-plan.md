# 和拍 Pro — Taro 小程序迁移准备与技术方案（Phase 0）

**文档版本：** Taro Phase 0  
**日期：** 2026-05  
**状态：** 迁移准备完成，可进入 Phase 1 编码

**关联文档：**

- [Web Phase 1 上线](../web-phase-1-release.md)
- [Web Phase 2 预研（已暂停）](./backend/web-phase-2-plan.md)
- [CloudBase 设计](./backend/cloudbase-design.md)

---

## 1. 为什么从 Web Phase 2 改为 Taro 迁移

| 因素 | 说明 |
|------|------|
| 产品目标转向 | 主战场从浏览器 H5 转向**微信生态与小程序上线** |
| Web Phase 2 成本 | CloudBase Web SDK + Web 登录（匿名/手机号/扫码）与小程序 **双轨身份** 维护成本高 |
| 已有资产 | CloudBase 云函数按 **wx.cloud + OPENID** 设计，Taro 天然对齐 |
| hepai-web 价值 | 继续作为**高保真 Web 演示版与设计源**，不废弃 |
| 旧原生 miniprogram | UI 过时，**冻结**不删；云函数/seed 保留复用 |

**明确暂停：** Web Phase 2B/2C、CloudBase Web SDK、Web 手机号/微信扫码登录。

---

## 2. 当前项目结构判断

```
hepai SaaS/
├── hepai-web/                 # 主前端设计源 + Web Mock 演示（HashRouter，已上线）
├── miniprogram/
│   ├── cloudfunctions/        # CloudBase 云函数（auth/activity/match/meetup/crm…）
│   ├── cloudbase/             # schema / indexes / seed
│   └── miniprogram/           # 旧原生 UI — 冻结，不迭代
└── hepai-taro/                # 【新建】Taro 3 + React + TS 小程序
```

```mermaid
flowchart LR
  subgraph keep [保留]
    Web[hepai-web]
    CF[cloudfunctions]
    Seed[cloudbase/seed]
    Legacy[legacy miniprogram UI]
  end
  subgraph new [新建]
    Taro[hepai-taro]
  end
  Web -->|UI/逻辑对照| Taro
  Taro -->|wx.cloud.callFunction| CF
  CF --> Seed
```

---

## 3. hepai-web 可复用资产清单

### 3.1 页面（24 路由，均可迁移）

源：[`src/router/index.tsx`](../src/router/index.tsx)

| 优先级 | 页面 | 路径 |
|--------|------|------|
| **P0** | Login, Onboarding, ProfileConfirm, Home, Match, CardDetail, MeetupSend, Inbox, MeetupDetail, FindMode, Memo, Crm, ContactDetail, Profile | 14 页主闭环 |
| P1 | ProfileEdit, Followups, ActivitySwitch, QuotaLimit, MeetupFail, Icebreaker | 6 页 |
| P2 | Scan, Enterprise, Organizer | 延后 |

**不迁移：** `PagePlaceholder.tsx`、`DevPreviewNav.tsx`（Web 开发专用）

### 3.2 组件（75 文件）

| 用户常用名 | hepai-web 实际 | 复用度 |
|------------|----------------|--------|
| AppShell | **PageShell** | 高（去 phone 外框） |
| PageHeader | **AppHeader** | 高 |
| BottomTab | **BottomTabBar** | 高 / 或 custom-tab-bar |
| PrimaryButton | **Button** | 高 |
| MatchCard, StatusTag, Tag, Avatar, EmptyState, FormField, SegmentedTabs, StatCard | 同名 | 高 |
| MatchCard 等 business | MeetupInboxItem, CrmContactRow… | 高 |

### 3.3 Service（8 组）

| Service | 复用 | Taro 适配 |
|---------|------|-----------|
| authService | 逻辑 100% | `wx.login` + auth 云函数 |
| activityService | 100% | — |
| matchService | 100% | — |
| meetupService | 100% | — |
| crmService | 100% | — |
| scanService | 中 | `wx.scanCode`（Phase 5+） |
| notificationService | 中 | 订阅消息（延后） |
| aiService | 低–中 | 继续 mock / 云函数 Phase 3 |

**共享：** `domain.ts`, `status.ts`, `cloudRoutes.ts`, `*Service.ts`, `serverSync.ts`, `mockAdapter.ts`

### 3.4 Store / 状态

| 模块 | 复用度 |
|------|--------|
| `appReducer.ts` / `appTypes.ts` | ~100% |
| `selectors.ts` | 100% |
| `initialState.ts` + `mock.ts` | 100% |
| `appStore.tsx` | Context 可用 |
| `useAppActions.ts` | 高 |

### 3.5 Constants / Types / Styles

- **types:** `domain.ts` — 直接共享
- **constants:** `status.ts`, `demoCopy.ts`, `assets.ts`（路径改 Taro static）
- **styles:** `tokens.css` → SCSS 变量；`*.module.css` → `.module.scss` + px→rpx

---

## 4. 不能直接迁移的内容

### 4.1 CSS

| 问题 | 处理 |
|------|------|
| CSS Modules + 固定 px | Taro postcss pxtransform（设计宽 390） |
| `:root` 变量 | SCSS 变量 |
| Google Fonts | 系统字体 |
| `backdrop-filter` / glass | 降级为纯色 |
| PageShell phone 框 / 100vh | 全屏 + safe-area |
| `:hover` | `:active` 或移除 |

### 4.2 浏览器 API

| Web | Taro |
|-----|------|
| `localStorage` / `sessionStorage` | `Taro.getStorageSync` |
| `fetch` | `Taro.request` / 云函数 |
| `document.body` portal | 页面内 fixed View |
| `navigator.clipboard` | `Taro.setClipboardData` |
| `react-router-dom` | Taro 路由 API |
| `window.wx`（hepai-web 特判） | Taro 内原生 `wx.cloud` |

### 4.3 组件需重写

- **Modal / BottomSheet** — portal + body overflow
- **Toast** — 改用 `Taro.showToast` 封装
- **useHorizontalScroll** — 改 `ScrollView scrollX`

---

## 5. Taro 页面映射表

| # | Web 路由 | Web 文件 | Taro 路径 | Tab | 优先级 | 难度 |
|---|----------|----------|-----------|-----|--------|------|
| 1 | `#/login` | `pages/Login` | `pages/login/index` | 否 | P0 | 低 |
| 2 | `#/onboarding` | `pages/Onboarding` | `pages/onboarding/index` | 否 | P0 | 中 |
| 3 | `#/onboarding/confirm` | `pages/ProfileConfirm` | `pages/profile-confirm/index` | 否 | P0 | 中 |
| 4 | `#/home` | `pages/Home` | `pages/home/index` | **是** | P0 | 中 |
| 5 | `#/match` | `pages/Match` | `pages/match/index` | **是** | P0 | 中 |
| 6 | `#/card/:id` | `pages/CardDetail` | `pages/card-detail/index` | 否 | P0 | 中 |
| 7 | `#/meetup/send/:id` | `pages/MeetupSend` | `pages/meetup-send/index` | 否 | P0 | 中 |
| 8 | `#/inbox` | `pages/Inbox` | `pages/inbox/index` | **是** | P0 | 中 |
| 9 | `#/meetup/:id` | `pages/MeetupDetail` | `pages/meetup-detail/index` | 否 | P0 | 中 |
| 10 | `#/meetup/:id/find` | `pages/FindMode` | `packageMeetup/find-mode/index` | 否 | P0 | 高 |
| 11 | `#/meetup/:id/memo` | `pages/Memo` | `packageMeetup/memo/index` | 否 | P0 | 中 |
| 12 | `#/crm` | `pages/Crm` | `pages/crm/index` | **是** | P0 | 中 |
| 13 | `#/contact/:id` | `pages/ContactDetail` | `packageCrm/contact-detail/index` | 否 | P0 | 中 |
| 14 | `#/profile` | `pages/Profile` | `pages/profile/index` | **是** | P0 | 低 |
| 15–20 | P1 路由 | … | profile-edit, followups 等 | 否 | P1 | 低–中 |
| 21–23 | scan/enterprise/organizer | … | 延后 | 否 | P2 | — |

**分包：**

- 主包：auth 流 + 5 Tab
- `packageMeetup`：约见相关
- `packageCrm`：名片/联系人/活动切换

---

## 6. 组件迁移表

| 组件 | Taro 化 | div→View | DOM 依赖 | rpx | 保留同名 |
|------|---------|----------|----------|-----|----------|
| PageShell | 是 | 是 | 无 | 是 | 是 |
| AppHeader | 是 | 是 | 无 | 是 | 是 |
| BottomTabBar | 是/原生 Tab | 是 | 无 | 是 | 是 |
| Button | 是 | button→View | 无 | 是 | 是 |
| StatusTag | 是 | 是 | 无 | 是 | 是 |
| Tag | 是 | 是 | 无 | 是 | 是 |
| EmptyState | 是 | 是 | 无 | 是 | 是 |
| Avatar | 是 | Image | 无 | 是 | 是 |
| FormField | 是 | Input | 无 | 是 | 是 |
| SegmentedTabs | 是 | 是 | 无 | 是 | 是 |
| StatCard | 是 | 是 | 无 | 是 | 是 |
| MatchCard | 是 | 是 | 无 | 是 | 是 |
| Modal | 重写 | 是 | portal | 是 | API 保留 |
| BottomSheet | 重写 | 是 | portal | 是 | API 保留 |
| Toast | 封装 | — | — | — | Taro.showToast |

---

## 7. Service 迁移方案

```mermaid
sequenceDiagram
  participant Page as TaroPage
  participant Actions as useAppActions
  participant Request as request.ts
  participant WxCloud as wx.cloud
  participant CF as cloudfunctions

  Page->>Actions: service method
  Actions->>Request: mockAdapter options.http
  alt mockMode_true
    Request->>Request: runMock reducer
  else mockMode_false
    Request->>WxCloud: callFunction
    WxCloud->>CF: action payload
    CF-->>Request: ApiResponse
    Request->>Actions: sync store
  end
```

| 项 | 方案 |
|----|------|
| 云函数 | 复用 [`miniprogram/cloudfunctions/`](../../miniprogram/cloudfunctions/) |
| project.config | `cloudfunctionRoot: "../miniprogram/cloudfunctions"` |
| 调用 | 复用 `cloudRoutes.ts` + `cloudbaseClient.ts`（`wx.cloud`，**非 Web SDK**） |
| mockMode=true | 与 hepai-web 相同 |
| mockMode=false | `cloudbaseEnabled=true` → Taro 内 `hasWxCloud()` 恒 true |
| hepai-web | **不修改**；Phase 1–4 先拷贝代码到 hepai-taro |

### 各 Service 接 CloudBase action 对照

| Service | 云函数 | 主要 actions |
|---------|--------|--------------|
| authService | auth | login, getCurrentUser, completeOnboarding, confirmProfile |
| activityService | activity | getActivities, getActivityDetail |
| matchService | match | getRecommendations, getUserDetail, getQuota |
| meetupService | meetup | getMeetupInbox, createMeetupCard, respondMeetup, startFinding, confirmMet… |
| crmService | crm | getContacts, saveMemo, updateContactStatus, updateFollowUp |
| scanService | scan | resolveScanResult（Phase 5+） |
| notificationService | notification | getSubscribeStatus（Phase 5+） |
| aiService | ai / mock | 继续 mock |

---

## 8. CloudBase 复用方案

### 8.1 控制台准备（Phase 5 前可并行）

1. 创建 10 个集合（见 `miniprogram/cloudbase/schema/collections.json`）
2. 导入 seed（`activities` → `follow_ups`，跳过 scan_codes）
3. 部署云函数：auth, activity, match, meetup, crm
4. `users.u0.openid` 留空，首次 wx.login 绑定

### 8.2 与 hepai-web 差异

| 项 | hepai-web | hepai-taro |
|----|-----------|------------|
| 调用通道 | wx.cloud 不可用 → mock | **wx.cloud 原生** |
| Web SDK | 已暂停 | **不使用** |
| 静态托管 | 继续 Mock 演示 | 不适用 |

---

## 9. 登录方案（Taro 小程序）

| 方案 | 阶段 | 说明 |
|------|------|------|
| **wx.login + auth.login** | Phase 5 | 与 OPENID 云函数对齐，**首选** |
| **手机号 getPhoneNumber** | Phase 6+ | 需企业认证，正式上线 |
| **CloudBase users 绑定** | Phase 5 | seed u0 绑定策略 |
| **mockMode 演示** | Phase 1–4 | 保留，审核/开发用 |
| **微信开放平台 Web 扫码** | **不做** | 非小程序路径 |

Phase 1–4 全程 `mockMode=true`，不强制真登录。

---

## 10. 推荐目录结构

**推荐：方案 A — 新建 `hepai-taro/`**

| 方案 | 结论 |
|------|------|
| A: hepai-taro/ | **推荐** — 与 web/legacy 解耦，cloudfunctionRoot 指向现有云函数 |
| B: miniprogram 内 Taro | 与原生页混杂 |
| C: 替换旧页面 | 风险高 |

```
hepai-taro/
├── config/           # Taro 编译配置
├── src/
│   ├── app.ts        # wx.cloud.init
│   ├── app.config.ts # pages + tabBar + subPackages
│   ├── pages/        # 主包页面
│   ├── packageMeetup/
│   ├── packageCrm/
│   ├── components/
│   ├── services/
│   ├── store/
│   ├── constants/
│   ├── data/
│   └── styles/
├── project.config.json
└── package.json
```

---

## 11. Taro 迁移阶段计划

| 阶段 | 内容 | 产出 |
|------|------|------|
| **Phase 0** | 迁移准备报告 | 本文档 |
| **Phase 1** | Taro 工程骨架 | hepai-taro/、TabBar、分包、cloud init |
| **Phase 2** | 设计系统 + 基础组件 | tokens、Button、StatusTag、PageShell、AppHeader |
| **Phase 3** | P0 页面 UI | 14 页可导航、结构对齐 hepai-web |
| **Phase 4** | mock store + 状态 | reducer/services 拷贝，mock 闭环 |
| **Phase 5** | CloudBase 登录 + 读 | wx.login、getMeetupInbox 等 |
| **Phase 6** | 真实写入 | createMeetupCard、saveMemo 等 |
| **Phase 7** | 归档 legacy | 文档标记旧 miniprogram 只读 |

**本轮不做：** Web SDK、Web 登录、AI/企业/订阅优先、旧原生 UI 迭代

---

## 12. 风险点

| # | 风险 | 缓解 |
|---|------|------|
| 1 | 双代码库 drift | hepai-web 为设计源；Phase 4+ 考虑 `packages/shared` |
| 2 | CSS 还原度 | 390 设计宽 + rpx；逐页 diff |
| 3 | 分包体积 | 图片放 CDN / 压缩 figma assets |
| 4 | 云函数 OPENID 仅小程序 | Web 登录已暂停，无冲突 |
| 5 | mock 与云数据不一致 | Phase 5 前仅 mock；seed 与 mock.ts 已对齐 |
| 6 | 真写入污染 seed | Phase 6 用独立云环境或 reset 脚本 |
| 7 | Taro/React 版本 | 锁定 Taro 3.6+ / React 18 |

---

## 13. 是否建议正式进入 Taro Phase 1

**建议进入。**

**条件：**

- 确认 **hepai-taro/** + **Taro 3 + React + TS**
- hepai-web 保持线上 Mock 演示不变
- CloudBase seed/云函数在 Phase 5 前完成控制台部署

**Phase 1 预估：** 1–2 天（脚手架 + Tab + 空页 + cloudfunctionRoot）

---

## 附录 A — 作品集介绍（小程序方向）

**和拍 Pro** 是一款面向会议场景的 AI 商务社交小程序。产品实现 **匹配 → 约见 → 找人 → 商业备忘 → CRM** 完整闭环。技术栈为 Taro + React + CloudBase，高保真 UI 源自 hepai-web 设计系统，后端复用微信云开发云函数与云数据库。

---

## 附录 B — 相关路径索引

| 资源 | 路径 |
|------|------|
| Web 演示线上 | [web-phase-1-release.md](../web-phase-1-release.md) |
| 云函数 | [`miniprogram/cloudfunctions/`](../../miniprogram/cloudfunctions/) |
| Seed | [`miniprogram/cloudbase/seed/`](../../miniprogram/cloudbase/seed/) |
| hepai-web 路由 | [`src/router/index.tsx`](../src/router/index.tsx) |
| Taro 工程 | [`hepai-taro/`](../../hepai-taro/)（Phase 1 起） |
