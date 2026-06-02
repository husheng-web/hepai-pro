# 和拍 Pro — CloudBase 配置与部署

本目录包含云数据库集合说明、索引配置与 Phase 1 种子数据。云函数代码位于 [`../cloudfunctions/`](../cloudfunctions/)。

## 前置条件

- 微信开发者工具已开通**云开发**
- `miniprogram/project.config.json` 中 `cloudfunctionRoot` 指向 `cloudfunctions/`
- 小程序 `app.js` 中初始化：`wx.cloud.init({ env: 'your-env-id' })`

## 1. 创建集合

在云开发控制台 → 数据库，按 [`schema/collections.json`](schema/collections.json) 创建 13 个集合（名称必须一致）：

`users`, `user_profiles`, `activities`, `activity_members`, `matches`, `meetups`, `meeting_points`, `memos`, `contacts`, `follow_ups`, `scan_codes`, `notifications`, `ai_jobs`

可选：`notification_prefs`（订阅偏好，由 `notification` 云函数使用）

**权限：** 所有业务集合建议设为「仅管理端可读写」或「仅云函数可读写」，勿对客户端开放 `users` / `scan_codes` 等敏感集合。详见设计文档 `hepai-web/acceptance/backend/cloudbase-design.md`。

## 2. 创建索引

参考 [`indexes.json`](indexes.json)，在控制台为各集合添加组合索引（尤其 `users.openid` 唯一、`contacts` 三元组唯一、`meetups.code`）。

## 3. 导入种子数据

将 [`seed/`](seed/) 下 JSON 逐文件导入对应集合（控制台 → 导入 → JSON）。导入顺序建议：

1. `activities.json`
2. `users.json`
3. `user_profiles.json`
4. `activity_members.json`
5. `meeting_points.json`
6. `matches.json`
7. `meetups.json`
8. `contacts.json`
9. `follow_ups.json`
10. `scan_codes.json`（Phase 2 扫码）

**演示账号 u0：** `users` 中 `u0.openid` 留空；首次真机调用 `auth.login` 时会自动绑定当前微信 openid 到 `u0`。

## 4. 部署云函数

在微信开发者工具中：

1. 右键 `cloudfunctions/common` → **安装依赖**（npm install）
2. 对每个函数目录执行同样操作：`auth`, `activity`, `match`, `meetup`, `crm`, `scan`, `notification`, `ai`
3. 右键各函数 → **上传并部署：云端安装依赖**

或在项目根目录（PowerShell）：

```powershell
cd "d:\code\hepai SaaS\miniprogram\cloudfunctions\common"
npm install
cd ..\auth; npm install
cd ..\activity; npm install
cd ..\match; npm install
cd ..\meetup; npm install
cd ..\crm; npm install
cd ..\scan; npm install
cd ..\notification; npm install
cd ..\ai; npm install
```

## 5. 调用约定

```js
wx.cloud.callFunction({
  name: 'meetup',
  data: {
    action: 'getMeetupInbox',
    payload: {}
  }
}).then(res => {
  // res.result: { success, data, message?, code?, error? }
})
```

| 云函数 | Phase | 主要 actions |
|--------|-------|----------------|
| `auth` | 1 | login, getCurrentUser, updateProfile, joinActivity, completeOnboarding, confirmProfile |
| `activity` | 1 | getActivities, switchCurrentActivity, getActivityDetail |
| `match` | 1 | getRecommendations, getUserDetail, favoriteUser, unfavoriteUser, exchangeCard, getQuota, getIcebreakers |
| `meetup` | 1 | createMeetupCard, getMeetupInbox, getMeetupDetail, respondMeetup, rescheduleMeetup, startFinding, confirmMet, markMissed, cancelMeetup, setOpeningTopic, getRecognitionCode, getMeetingPoints |
| `crm` | 1 | getContacts, getContactDetail, saveMemo, getFollowUps, updateFollowUp, markFollowUpDone, updateContactStatus, markProgressing, markDealClosed, markNoNeed, createFollowUp |
| `scan` | 2 | resolveScanResult |
| `notification` | 2 | getSubscribeStatus, updateSubscribeStatus, createNotification |
| `ai` | 3 | parseProfile, generateIcebreakers, enhanceMatchReason |

## 6. 共享包 hepai-common

路径：`cloudfunctions/common/`，各函数通过 `"hepai-common": "file:../common"` 引用。

提供：数据库初始化、`ok`/`fail` 响应、openid 鉴权、状态机校验、文档映射（`_id` → `id`、日期 → 毫秒）。

## 7. 联调检查清单

- [ ] 云环境 ID 与小程序 `wx.cloud.init` 一致
- [ ] 8 个云函数 + common 均已部署
- [ ] 种子数据已导入，`act1` / `u0` / `m1`–`m4` 可查
- [ ] `auth.login` 返回 `success: true` 且 `user.id === 'u0'`
- [ ] `meetup.getMeetupInbox` 返回 4 条约见
- [ ] `crm.getContacts` 按 tab 过滤正常

## 参考

- 设计文档：`hepai-web/acceptance/backend/cloudbase-design.md`
- 状态枚举：`hepai-web/src/constants/status.ts`
- Mock 数据：`hepai-web/src/data/mock.ts`
