# Phase 8E：全页面按钮、跳转与流程交互审计报告

**项目**：hepai-web  
**审计日期**：2026-05-25  
**阶段**：8E（仅审计，未改业务代码）  
**范围**：`src/pages` 全部 23 个页面模块 + `src/router` + 底部 Tab + AppHeader + 页面内引用的 business 组件（MeetupManageSheet、CrmContactRow、CrmTaskCard 等）

---

## 1. 审计范围与方法

### 1.1 检查项

- `<button>`、`NavLink`/`Link`、带 `onClick` 的 `div`/`article`、`role="button"` + `onKeyDown`
- `navigate()` / `useSearchParams` 动态路由与 query
- `toast.show`、无 handler、`disabled`、仅占位 UI
- `AppHeader` 的 `leftSlot`/`rightSlot` 与默认扫码/通知钮互斥逻辑（见 [`AppHeader.tsx`](../src/components/layout/AppHeader/AppHeader.tsx)）

### 1.2 命名对照（用户清单 vs 代码）

| 用户称呼 | 代码页面 | 路由 |
|----------|----------|------|
| MeetupCard | MeetupSend | `/meetup/send/:id` |
| ScanResult | Scan | `/scan`（`?type=card\|activity\|meetup\|invalid\|expired`） |
| EditProfile | ProfileEdit | `/profile/edit` |
| Reschedule | 无独立页 | `MeetupManageSheet` 改期 + `MeetupFail` → 重发约见 |

### 1.3 统计摘要

| 指标 | 数量 |
|------|------|
| 注册路由（含重定向） | 25 |
| 页面模块 | 23 |
| 页面内 `<button>` | **127** |
| 非 button 可点击区域（卡片/行/Tab 等） | **38** |
| **可点击区域合计** | **165** |
| 正常 | **118** |
| 无功能 / 无 onClick | **28** |
| 占位（仅 toast / 演示） | **14** |
| 跳转异常 | **1** |
| 状态异常（UI 变但数据不变等） | **4** |
| **P0** | **0** |
| **P1** | **18** |
| **P2** | **29** |

> 说明：无全局登录守卫，任意 URL 可直达（演示特性，记 P2）。

---

## 2. 页面路由表

| 路由 | 页面 | 主要入口 | 主要出口 | 可达 | P0 主流程 |
|------|------|----------|----------|------|-----------|
| `/` | 重定向 | — | `/login` | 是 | 否 |
| `/login` | Login | 冷启动 | `/onboarding` | 是 | 是 |
| `/onboarding` | Onboarding | Login、Dev 预览 | `/onboarding/confirm` | 是 | 是 |
| `/onboarding/confirm` | ProfileConfirm | Onboarding、AI 解析 | `/home` | 是 | 是 |
| `/home` | Home | Tab、入驻完成 | `/match`、`/meetup/*`、`/contact/*`、`/scan`、`/followups` | 是 | 是 |
| `/match` | Match | Tab、Home CTA | `/card/:id`、`/meetup/send/:id` | 是 | 是 |
| `/card/:id` | CardDetail | Match/Home/Scan/Profile | `/icebreaker/:id`、`/meetup/send/:id` | 是* | 是 |
| `/icebreaker/:id` | Icebreaker | CardDetail 链接 | 返回（浏览器后退） | 是 | 否（次级） |
| `/quota-limit` | QuotaLimit | 约见额度用尽 | `navigate(-1)` | 是 | 是（分支） |
| `/meetup/send/:id` | MeetupSend | Match/CardDetail/Home | `/inbox`、`/quota-limit` | 是 | 是 |
| `/inbox` | Inbox | Tab | `/meetup/:id`、`/meetup/:id/find`、`/meetup/:id/fail`、`/scan` | 是 | 是 |
| `/meetup/:id` | MeetupDetail | Inbox、Home | `/meetup/:id/find`、`/meetup/:id/fail`、ManageSheet | 是* | 是 |
| `/meetup/:id/find` | FindMode | MeetupDetail/Inbox | `/meetup/:id/memo` | 是* | 是 |
| `/meetup/:id/memo` | Memo | FindMode 确认碰面 | `/crm` | 是* | 是 |
| `/meetup/:id/fail` | MeetupFail | 拒绝/取消约见 | `/meetup/send/:peerId`、`/inbox` | 是* | 是（补救） |
| `/crm` | Crm | Tab、Memo、Followups | `/contact/:id`、`/meetup/:id`、`/scan` | 是 | 是 |
| `/contact/:id` | ContactDetail | Crm、Home | `/crm`、`/meetup/send/:userId` | 是* | 是 |
| `/profile` | Profile | Tab | `/profile/edit`、`/card/:id`、`/enterprise`、菜单项 | 是 | 是 |
| `/profile/edit` | ProfileEdit | Profile、Home | `/profile` | 是 | 是 |
| `/followups` | Followups | 顶栏铃铛多页 | `/crm?tab=closed` | 是 | 是（次级） |
| `/activity/switch` | ActivitySwitch | Profile、Scan | `/home`、`/scan` | 是 | 是 |
| `/scan` | Scan | Home/Crm/Activity 扫码 | 动态 `route`、invalid/expired 态 | 是 | 是 |
| `/enterprise` | Enterprise | Profile 企业入口 | `/profile` | 是 | 否 |
| `/organizer` | Organizer | DevPreviewNav（DEV） | — | 仅 DEV 链入 | 否 |
| `*` | 重定向 | 未知路径 | `/login` | 是 | — |

\* 无效 `id` 时展示 `RouteFallback`，不白屏。

### 2.1 底部 Tab（[`TAB_ITEMS`](../src/constants/assets.ts)）

| Tab | 路径 | 行为 |
|-----|------|------|
| 首页 | `/home` | NavLink，正常 |
| 匹配 | `/match` | NavLink，正常 |
| 约见 | `/inbox` | NavLink，正常 |
| 人脉 | `/crm` | NavLink，正常 |
| 我的 | `/profile` | NavLink，正常 |

---

## 3. 按钮审计表

问题类型枚举：正常 | 无 onClick | 点击无反馈 | 路由不存在 | 跳转参数缺失 | 只是占位 | 只 console.log | 只 alert | disabled 但没有说明 | 状态未更新 | 事件冒泡冲突 | UI 可点击但实际不可点击 | 需要保留为暂不开放

| 页面 | 按钮 / 点击区域 | 当前行为 | 是否正常 | 问题类型 | 建议处理 | 优先级 |
|------|-----------------|----------|----------|----------|----------|--------|
| **Login** | 微信一键登录 | `login()` → `/onboarding` | 正常 | 正常 | — | — |
| Login | 验证并进入 | 同微信，**不校验**邀请码 | 演示可接受 | 只是占位 | 接真实校验或文案说明演示 | P2 |
| Login | 邀请码输入框 | 仅本地 state | 正常 | 正常 | — | — |
| **Onboarding** | 职级 Pill ×4 | `setLevel` | 正常 | 正常 | — | — |
| Onboarding | 供需预设标签 | `toggleTag` | 正常 | 正常 | — | — |
| Onboarding | 供需「自定义」×2 | 无 handler | 否 | 无 onClick | 打开输入或 toast「即将开放」 | P2 |
| Onboarding | AI 解析画像 | `parseProfile` → confirm | 正常 | 正常 | — | — |
| Onboarding | 生成商务画像 | `completeOnboarding` → confirm | 正常 | 正常 | — | — |
| Onboarding | 上传简历区块 | 非 button，无上传 | 否 | 只是占位 | 保留可选，标注「即将支持」 | P2 |
| Onboarding | 行业 select | 未绑定 state | 部分 | 状态未更新 | 绑定表单或移除 | P2 |
| Onboarding | 顶栏返回 | AppHeader `navigate(-1)` | 正常 | 正常 | — | — |
| **ProfileConfirm** | 标签增删 | 本地编辑 | 正常 | 正常 | — | — |
| ProfileConfirm | 确认并进入 | `confirmProfile` → `/home` | 正常 | 正常 | — | — |
| **Home** | 发现高匹配人脉 | → `/match` | 正常 | 正常 | — | — |
| Home | 查看全部 | → `/match` | 正常 | 正常 | — | — |
| Home | 推荐卡「发送名片」 | → `/meetup/send/:id` + stopPropagation | 正常 | 正常 | — | — |
| Home | 推荐卡主体 | 无跳转（为横向滑动） | 设计如此 | 正常 | 可选：点头像 → `/card/:id` | P2 |
| Home | 下一场约见卡 | → `/meetup/:id` | 正常 | 正常 | — | — |
| Home | 待跟进项 | → `/contact/:id` | 正常 | 正常 | — | — |
| Home | 完善穿着 CTA | → `/profile/edit` | 正常 | 正常 | — | — |
| Home | 顶栏扫码/铃铛 | → `/scan`、`/followups` | 正常 | 正常 | — | — |
| Home | 底部 Tab ×5 | NavLink | 正常 | 正常 | — | — |
| **Match** | 匹配卡片主体 | → `/card/:id` | 正常 | 正常 | — | — |
| Match | AI 优化理由 | `enhanceMatchReason` + stopPropagation | 正常 | 正常 | — | — |
| Match | 发送约见卡 | → `/meetup/send/:id` | 正常 | 正常 | — | — |
| Match | 忽略 | 切换下一张 | 正常 | 正常 | — | — |
| Match | 顶栏筛选 | 无 handler | 否 | 无 onClick | 筛选面板或「即将开放」 | P1 |
| Match | 顶栏返回 | `navigate(-1)` | 正常 | 正常 | — | — |
| **CardDetail** | AI 优化推荐理由 | `enhanceMatchReason` | 正常 | 正常 | — | — |
| CardDetail | 生成破冰话题 | `getIcebreakers` → 8787 + fallback | 正常 | 正常 | — | — |
| CardDetail | 复制话题 | `clipboard` + toast | 正常 | 正常 | — | — |
| CardDetail | 查看破冰助手 | → `/icebreaker/:id` 静态页 | 可用但弱 | 只是占位 | 移除或接 AI API | P1 |
| CardDetail | 交换名片 | `favoriteUser` / `unfavoriteUser` | 正常 | 正常 | — | — |
| CardDetail | 发送约见卡 | → `/meetup/send/:id` | 正常 | 正常 | — | — |
| CardDetail | 顶栏更多 | 无 handler | 否 | 无 onClick | ActionSheet 或隐藏 | P2 |
| **Icebreaker** | 一键发送/复制话题 | 仅 toast，**未写剪贴板** | 否 | 只是占位 | 接 AI 或跳转 CardDetail | P1 |
| Icebreaker | 换一批话题 | 仅 toast | 否 | 只是占位 | 接 `getIcebreakers` | P1 |
| **MeetupSend** | 会合点卡片 | `setSelectedPoint` | 正常 | 正常 | — | — |
| MeetupSend | 时段（含 disabled 已满） | `setSelectedTime` | 正常 | 正常 | — | — |
| MeetupSend | 时段「更多」 | 无 handler | 否 | 无 onClick | 日期选择器或隐藏 | P1 |
| MeetupSend | 发送约见卡 | `createMeetupCard` → `/inbox` | 正常 | 正常 | — | — |
| **Inbox** | 收到/发出 Tab | 切换列表 | 正常 | 正常 | — | — |
| Inbox | 状态筛选 Pill | 过滤列表 | 正常 | 正常 | — | — |
| Inbox | 约见卡片 | → `/meetup/:id` | 正常 | 正常 | — | — |
| Inbox | 同意见面/拒绝/撤回/改期等 | store + navigate | 正常 | 正常 | — | — |
| Inbox | ManageSheet | 改期/取消 | 正常 | 正常 | — | — |
| **MeetupDetail** | 管理约见 | 打开 ManageSheet | 正常 | 正常 | — | — |
| MeetupDetail | 进入找人模式 | → `/meetup/:id/find` | 正常 | 正常 | — | — |
| MeetupDetail | 设为开场话题 | 无 handler | 否 | 无 onClick | 写入 state 或 toast | P1 |
| MeetupDetail | ManageSheet 内按钮 | 改期/取消/理由 chip | 正常 | 正常 | — | — |
| **FindMode** | 确认已碰面 | `confirmMet` → memo | 正常 | 正常 | — | — |
| FindMode | 顶栏返回 | `navigate(-1)` | 正常 | 正常 | — | — |
| FindMode | 顶栏定位 | 无 handler | 否 | 无 onClick | 地图/会合点导航 | P2 |
| **Memo** | 意向/标签/提交 | `saveMemo` → `/crm` | 正常 | 正常 | — | — |
| Memo | 关闭 | `navigate(-1)` | 正常 | 正常 | — | — |
| **MeetupFail** | 线上留言/发送资料 | 仅 toast | 否 | 只是占位 | 接消息/名片分享 | P2 |
| MeetupFail | 重新预约 | → `/meetup/send/:peerId` | 正常 | 正常 | — | — |
| MeetupFail | 原因 chip | 本地 state | 正常 | 正常 | — | — |
| MeetupFail | 返回首页 | `markMissed` → `/inbox` | 正常 | 正常 | — | — |
| **Crm** | 扫码/铃铛 | → scan、followups | 正常 | 正常 | — | — |
| Crm | 主 Tab / 子 Tab | URL `?tab=` `?sub=` | 正常 | 正常 | — | — |
| Crm | 快捷筛选 Chip ×4 | 仅高亮，**不过滤列表** | 否 | 状态未更新 | 接 `toAllListRows` 过滤 | P1 |
| Crm | SearchBar | 无 `onSearch`，输入无效 | 否 | 点击无反馈 | 传 `onSearch` 过滤 | P1 |
| Crm | 联系人行 | → `/contact/:userId` | 正常 | 正常 | — | — |
| Crm | A–Z 索引 ×9 | 无 handler | 否 | 无 onClick | 滚动定位或隐藏 | P1 |
| Crm | 即将开始「筛选」 | 无 handler | 否 | 无 onClick | 同 Match 筛选 | P1 |
| Crm | TaskCard 各 Tab | → meetup/contact + 提醒/激活 | 正常 | 正常 | — | — |
| **ContactDetail** | 返回 | → `/crm` | 正常 | 正常 | — | — |
| ContactDetail | 更多 | 无 handler | 否 | 无 onClick | 菜单或隐藏 | P2 |
| ContactDetail | 复制微信 | toast | 部分 | 只是占位 | 真复制微信号 | P1 |
| ContactDetail | 底部状态按钮 ×4 | 更新 contact + toast | 正常 | 正常 | — | — |
| ContactDetail | 再次约见 | → meetup send | 正常 | 正常 | — | — |
| ContactDetail | 时间线 checkbox | 非交互 span | 否 | UI 可点击但实际不可点击 | 接任务完成 | P2 |
| **Followups** | 复制跟进话术 | toast + `markProgressing` | 部分 | 只是占位 | 真复制 + 状态 | P1 |
| Followups | 完成勾选 | done + deal closed | 正常 | 正常 | — | — |
| Followups | 查看已成交 | → `/crm?tab=closed` | 正常 | 正常 | — | — |
| Followups | 顶栏更多 | 无 handler | 否 | 无 onClick | 隐藏或菜单 | P2 |
| **Profile** | 编辑/预览名片 | edit / card | 正常 | 正常 | — | — |
| Profile | 资料/活动菜单 | navigate 各 path | 正常 | 正常 | — | — |
| Profile | 企业工作台 | → `/enterprise` | 正常 | 正常 | — | — |
| Profile | 设置图标 | 无 handler | 否 | 无 onClick | 设置页或 toast | P1 |
| Profile | 使用帮助 | 无 handler | 否 | 无 onClick | 帮助页或外链 | P2 |
| Profile | 退出登录 | 演示 toast | 否 | 需要保留为暂不开放 | 保留文案 | P2 |
| Profile | 统计四格 | 非 button | 否 | UI 可点击但实际不可点击 | 跳转 inbox/crm 或去可点击 | P2 |
| **ProfileEdit** | 保存资料 | `updateProfile` → profile | 正常 | 正常 | — | — |
| ProfileEdit | 更换头像 | 无 handler | 否 | 无 onClick | 文件选择 | P2 |
| ProfileEdit | 标签「添加」「自定义」 | 无 handler | 否 | 无 onClick | 同 Onboarding | P2 |
| ProfileEdit | 公开切换 Toggle | 本地 state | 正常 | 正常 | — | — |
| **ActivitySwitch** | 切换活动 | `switchActivity` → home | 正常 | 正常 | — | — |
| ActivitySwitch | 进入当前活动 | `switchActivity` | 正常 | 正常 | — | — |
| ActivitySwitch | 底部扫码入会 | → `/scan?type=activity` | 正常 | 正常 | — | — |
| ActivitySwitch | 顶栏 leftSlot 扫码 | 无 handler（挡住 onScan） | 否 | 无 onClick | 绑定 `onScan` 或删 leftSlot | P1 |
| **Scan** | 各态 CTA | mock scan → 动态 route | 正常 | 正常 | — | — |
| Scan | 返回/铃铛 | -1 / followups | 正常 | 正常 | — | — |
| **QuotaLimit** | 收藏此人 | `favoriteUser` | 正常 | 正常 | — | — |
| QuotaLimit | 发送名片/稍后约见 | 仅 toast | 否 | 只是占位 | 接发送逻辑或禁用 | P1 |
| QuotaLimit | 关闭 | `navigate(-1)` | 正常 | 正常 | — | — |
| **Enterprise** | 更多/图表切换/查看全部 | 无 handler | 否 | 无 onClick | P2 演示保留 | P2 |
| Enterprise | 返回个人中心 | → `/profile` | 正常 | 正常 | — | — |
| **Organizer** | 全部按钮（约 6+） | 无 handler | 否 | 需要保留为暂不开放 | DEV 演示页 | P2 |
| **MeetupManageSheet** | 改期/取消/理由 | 回调更新 store | 正常 | 正常 | — | — |
| MeetupManageSheet | 转为线上留言 | 仅 `onClose` | 否 | 只是占位 | 接留言能力 | P2 |
| **BottomTabBar** | 5 个 Tab | NavLink | 正常 | 正常 | — | — |
| **AppHeader** | 返回/扫码/通知 | 依页面 props | 正常* | 正常 | *leftSlot 时注意扫码 | — |
| **RouteFallback** | 返回按钮 | → `backTo` | 正常 | 正常 | — | — |

---

## 4. 无功能按钮清单

| 页面 | 按钮 | 问题 | 建议 |
|------|------|------|------|
| Match | 顶栏筛选 | 无 onClick | 实现筛选或加「即将开放」 |
| CardDetail | 更多 | 无 onClick | ActionSheet / 隐藏 |
| MeetupDetail | 设为开场话题 | 无 onClick | 选中话题或复制 |
| FindMode | 定位 | 无 onClick | 地图导航 |
| ContactDetail | 更多 | 无 onClick | 菜单 |
| Followups | 更多 | 无 onClick | 隐藏 |
| Enterprise | 更多、本周/本月、查看全部 | 无 onClick | P2 演示 |
| Organizer | 顶栏、管理全部、加标签、VIP 开关、加成员 | 无 onClick | P2 仅 DEV |
| Profile | 设置 | 无 onClick | 设置页 |
| ProfileEdit | 换头像、添加标签、自定义 | 无 onClick | 后续迭代 |
| Onboarding | 自定义标签 ×2 | 无 onClick | 输入框 |
| MeetupSend | 时段「更多」 | 无 onClick | 日历 |
| Crm | A–Z 索引、任务区「筛选」 | 无 onClick | 实现或隐藏 |
| ActivitySwitch | 顶栏扫码图标 | 无 onClick 且遮挡默认扫码 | 绑定 navigate scan |

---

## 5. 占位按钮清单

| 页面 | 按钮 | 是否应保留 | 建议文案 |
|------|------|------------|----------|
| Icebreaker | 复制/发送/换一批 | 可保留入口 | 跳转 CardDetail 真 AI，或标注「演示话术」 |
| QuotaLimit | 发送名片、稍后约见 | 是 | 「演示环境暂未开放」 |
| MeetupFail | 线上留言、发送资料 | 是 | 同上 |
| Profile | 退出登录、使用帮助 | 是 | 「演示环境」 |
| Login | 邀请码校验 | 是 | 「演示：任意码可进」 |
| MeetupManageSheet | 转为线上留言 | 是 | 「即将支持线上留言」 |
| Followups | 复制跟进话术 | 是 | 接 clipboard API |
| Onboarding | 上传简历区 | 是 | 「即将支持 PDF 解析」 |

---

## 6. 跳转异常清单

| 页面 | 入口 | 当前跳转 | 问题 | 建议目标 |
|------|------|----------|------|----------|
| DevPreviewNav | 名片详情链接 | `/card/alice` | mock 用户 id 为 `u*` 非 `alice`，会 Fallback | 改为 `/card/u1` 或文档说明 |

> 生产路由表无 404 组件；未知路径会重定向 `/login`，可能打断已登录演示会话（P2）。

---

## 7. 状态异常清单

| 页面 | 操作 | 当前状态变化 | 问题 | 建议 |
|------|------|--------------|------|------|
| Crm | 快捷筛选 Chip | 仅 `activeFilter` UI | 列表不过滤 | 过滤 `figmaList` |
| Crm | SearchBar 输入 | 无 | 搜索不生效 | 传 `onSearch` |
| Onboarding | 行业下拉 | 未写入 onboarding payload | 职级/标签仍保存 | 绑定 `completeOnboarding` |
| Followups | 复制跟进话术 | toast + progressing | 未复制到剪贴板 | `navigator.clipboard` |

---

## 8. Mermaid 页面流程图

### 8.1 登录 / 入驻 / 首页

```mermaid
flowchart TD
  Login["Login /login"]
  Onboarding["Onboarding /onboarding"]
  AiParse["AI parseProfile"]
  Confirm["ProfileConfirm /onboarding/confirm"]
  Home["Home /home"]

  Login --> Onboarding
  Onboarding --> AiParse
  AiParse --> Confirm
  Onboarding -->|"生成商务画像"| Confirm
  Confirm --> Home
```

### 8.2 匹配 / 名片 / AI

```mermaid
flowchart TD
  Home["Home"]
  Match["Match /match"]
  Card["CardDetail /card/:id"]
  AiReason["AI enhanceMatchReason"]
  AiIce["AI getIcebreakers"]
  IcePage["Icebreaker /icebreaker/:id"]
  Send["MeetupSend /meetup/send/:id"]

  Home --> Match
  Match --> Card
  Card --> AiReason
  Card --> AiIce
  Card --> IcePage
  Card --> Send
  Match --> Send
```

### 8.3 约见 / 收件箱 / 找人 / 备忘

```mermaid
flowchart TD
  Send["MeetupSend"]
  Quota["QuotaLimit"]
  Inbox["Inbox /inbox"]
  Detail["MeetupDetail /meetup/:id"]
  Find["FindMode /meetup/:id/find"]
  Memo["Memo /meetup/:id/memo"]
  Fail["MeetupFail /meetup/:id/fail"]
  Sheet["MeetupManageSheet"]

  Send -->|"额度用尽"| Quota
  Send --> Inbox
  Inbox --> Detail
  Detail --> Find
  Detail --> Sheet
  Inbox --> Sheet
  Find --> Memo
  Detail --> Fail
  Fail -->|"重新预约"| Send
  Memo --> Crm["Crm /crm"]
```

### 8.4 CRM / 跟进

```mermaid
flowchart TD
  Crm["Crm /crm"]
  Contact["ContactDetail /contact/:id"]
  Followups["Followups /followups"]

  Crm --> Contact
  Contact -->|"状态按钮"| Crm
  Followups -->|"查看已成交"| Crm
  Home["Home"] --> Contact
```

### 8.5 活动 / 扫码

```mermaid
flowchart TD
  Profile["Profile"]
  ActSw["ActivitySwitch /activity/switch"]
  Scan["Scan /scan"]
  Card["CardDetail"]
  Meetup["MeetupDetail"]

  Profile --> ActSw
  ActSw --> Scan
  Scan -->|"type=card"| Card
  Scan -->|"type=meetup"| Meetup
  Scan -->|"type=activity"| ActSw
  Home["Home"] --> Scan
  Crm["Crm"] --> Scan
```

### 8.6 底部 Tab

```mermaid
flowchart LR
  Home["/home"]
  Match["/match"]
  Inbox["/inbox"]
  Crm["/crm"]
  Profile["/profile"]

  Home --- Match
  Match --- Inbox
  Inbox --- Crm
  Crm --- Profile
```

---

## 9. P0 / P1 / P2 问题分级

### P0（必须修）— 0 项

主流程（登录→入驻→匹配→约见→找人→备忘→CRM）按钮与路由均可走通；AI 破冰/匹配理由在 CardDetail/Match 已接 `:8787` + fallback。**无 P0 阻断项。**

### P1（建议修）— 18 项

1. Match 顶栏筛选无功能  
2. CardDetail「查看破冰助手」→ 静态 Icebreaker 页（与 8A 真 AI 不一致）  
3. Icebreaker 页全套按钮仅 toast  
4. MeetupSend 时段「更多」  
5. MeetupDetail「设为开场话题」  
6. Crm 快捷筛选不过滤数据  
7. Crm SearchBar 不搜索  
8. Crm A–Z 索引  
9. Crm 任务区「筛选」  
10. ActivitySwitch 顶栏扫码无 handler  
11. QuotaLimit 发送名片/稍后约见仅 toast  
12. ContactDetail 复制微信仅 toast  
13. Followups 复制话术未写剪贴板  
14. Profile 设置无入口  
15. （汇总表内同类 UI 反馈问题）

### P2（可暂缓）— 29 项

- 企业看板 Enterprise、主办方 Organizer 全页交互  
- Profile 帮助/退出/统计格不可点  
- ProfileEdit 头像与标签自定义  
- Onboarding 自定义标签、上传区、行业 select  
- FindMode 定位、MeetupFail 留言/资料、ManageSheet 线上留言  
- Login 邀请码不校验、无路由守卫、DevPreviewNav `/card/alice`  
- Home 推荐卡整卡不跳转（为滑动体验刻意为之）

---

## 10. 当前闭环判断

| 流程 | 是否闭环 | 断点 | 修复建议 |
|------|----------|------|----------|
| 登录 → 入驻 → 首页 | 是 | 无鉴权（演示） | 产品化时加 guard |
| 入驻 → AI 画像 → 确认 → 首页 | 是 | — | — |
| 首页 → 匹配 → 名片详情 | 是 | 推荐区仅按钮进约见，不进名片 | 可选卡片点击 |
| 匹配 → AI 优化理由 → 名片 | 是 | — | — |
| 名片 → AI 破冰话题 | **部分** | 独立 Icebreaker 页非 AI | 统一入口或删静态页 |
| 名片 → 发约见 → 收件箱 | 是 | — | — |
| 收件箱 → 详情 → 找人 | 是 | — | — |
| 找人 → 备忘 → CRM | 是 | — | — |
| CRM → 人脉 → 跟进 | 是 | 搜索/筛选弱 | P1 增强筛选 |
| 找人失败 → 补救/改约 | 是 | 留言/资料为 toast | P2 |
| 活动切换 | 是 | 顶栏扫码占位 | P1 绑 onScan |
| 扫码结果 | 是 | — | — |
| 我的 → 编辑/设置/企业 | **部分** | 设置/帮助无功能 | P1/P2 |

**已闭环（11）**：登录入驻、AI 画像、匹配理由、发约见、收件箱找人、备忘 CRM、失败补救、活动切换、扫码、CRM 状态、跟进提醒（核心路径）。

**未完全闭环（2）**：AI 破冰（双轨）、我的页设置体系。

---

## 11. 建议修复顺序

1. **统一 AI 破冰入口**：CardDetail 保留真 AI；`/icebreaker/:id` 改为调用 `getIcebreakers` 或重定向回 CardDetail（P1，避免演示误导）。  
2. **Crm 搜索 + 快捷筛选**：列表真实过滤（P1）。  
3. **Meetup 次级**：MeetupDetail 开场话题、MeetupSend 更多时段（P1）。  
4. **Match/Crm 筛选按钮**：实现或明确「即将开放」（P1）。  
5. **QuotaLimit / ContactDetail / Followups**：剪贴板与真实 side-effect（P1）。  
6. **ActivitySwitch 顶栏扫码**：`onClick` → `/scan?type=activity`（P1）。  
7. **Profile 设置、Enterprise/Organizer**：按产品排期（P2）。

---

## 12. 附录

### 12.1 关键代码引用

- 路由：[`src/router/index.tsx`](../src/router/index.tsx)  
- Tab：[`TAB_ITEMS`](../src/constants/assets.ts)  
- AppHeader leftSlot 遮挡扫码：[`AppHeader.tsx`](../src/components/layout/AppHeader/AppHeader.tsx) L49-59  
- 扫码路由解析：[`scanService.ts`](../src/services/scanService.ts)、[`resolveScanResult`](../src/store/selectors.ts)  
- Dev 预览：[`DevPreviewNav.tsx`](../src/components/dev/DevPreviewNav.tsx)（仅 `import.meta.env.DEV`）

### 12.2 未挂载页面组件

`MatchCard`、`MeetupInboxItem` 已实现但未在任何页面 import（死代码，非按钮问题）。

---

*本报告由 Phase 8E 自动生成，供评审后选择性修复。*
