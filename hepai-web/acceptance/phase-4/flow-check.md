# Phase 4 主流程验收清单

## 前置条件

1. DevTools → Application → Local Storage，清空 `hepai-app-state-v1`
2. 或控制台：`localStorage.removeItem('hepai-app-state-v1')` 后刷新
3. 或使用 Profile 页「重置演示数据」（`resetMockSession`）

## 13 步手动验收（经 Service 层）

| # | 步骤 | 预期（经 useAppActions） |
|---|------|--------------------------|
| 1 | `/login` → 微信登录 | `login()` → LOGIN，跳转 onboarding |
| 2 | `/onboarding` → 生成商务画像 | `completeOnboarding()` |
| 3 | `/onboarding/confirm` → 确认并开始匹配 | `confirmProfile()` → home |
| 4 | `/home` 查看统计 | 剩余约见卡、待确认、任务来自 store（只读 selectors） |
| 5 | `/match` → `/card/:id` → `/meetup/send/:id` | `createMeetupCard()`，quota+1，跳转 inbox |
| 6 | `/inbox` → 同意见面 | `acceptMeetup()` → accepted + meetup_confirmed |
| 7 | `/meetup/:id` → `/meetup/:id/find` | `startFinding()` → `confirmMet()` → memo |
| 8 | `/meetup/:id/memo` 填写并保存 | `saveMemo()` → follow_pending，跳转 contact |
| 9 | `/contact/:id` → 标记推进中 | `markProgressing()` |
| 10 | 标记成交 | `markDealClosed()` → home |
| 11 | **刷新页面** | localStorage 状态保持 |
| 12 | `/scan?type=card` 等 5 态 CTA | `handle*Scan()` 返回 route 后 navigate |
| 13 | `/activity/switch` 切换活动 | `switchActivity()` → home 显示新活动 |

## P1 补充

- [ ] `/followups` — `markFollowUpDone` / `markProgressing` / `markDealClosed`
- [ ] `/profile/edit` — `updateProfile()` 后 profile 刷新
- [ ] `/quota-limit?userId=u1` — `favoriteUser()` + Toast
- [ ] `/meetup/:id/fail` — `markMissed()` + 返回 inbox
- [ ] MeetupDetail 改约 sheet — `rescheduleMeetup()` / `cancelMeetup()`
- [ ] MeetupDetail 破冰话题 — `getIcebreakers()` 异步加载（非页面 import mock）

## CRM Tab

- [ ] `/crm?tab=all|pending|progress|closed|none` 列表来自 store viewModels

## 自动化

```bash
npm run build
npm run audit:phase-4
npm run screenshots:all   # 期望 31/31
```

## Service 层观察点

- 写操作应有 ~200–500ms 感知延迟（mockAdapter）
- 失败时页面 Toast 显示 `res.error`
- Network 面板无真实 API 请求（mockMode=true）
