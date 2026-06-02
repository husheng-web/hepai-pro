# Phase 3 主流程验收清单

## 前置条件

1. 打开 DevTools → Application → Local Storage，清空 `hepai-app-state-v1`，或在控制台执行 `localStorage.removeItem('hepai-app-state-v1')` 后刷新
2. 或使用应用内 `resetMockData()` 重置种子数据

## 11 步手动验收

| # | 步骤 | 预期 |
|---|------|------|
| 1 | `/login` → 微信登录 | dispatch `LOGIN`，跳转 onboarding |
| 2 | `/onboarding` → 生成商务画像 | dispatch `COMPLETE_ONBOARDING` |
| 3 | `/onboarding/confirm` → 确认并开始匹配 | dispatch `CONFIRM_PROFILE`，跳转 home |
| 4 | `/home` 查看统计 | 剩余约见卡、待确认、进行中任务来自 store |
| 5 | `/match` → `/card/:id` → `/meetup/send/:id` | 发送约见卡，quota+1，跳转 inbox |
| 6 | `/inbox` → 同意见面 | meetup=accepted，contact=meetup_confirmed |
| 7 | `/meetup/:id` → `/meetup/:id/find` | startFinding，确认已碰面 → memo |
| 8 | `/meetup/:id/memo` 填写并保存 | saveMemo，contact=follow_pending，跳转 contact |
| 9 | `/contact/:id` → 标记推进中 | contact=progressing |
| 10 | 标记成交 | contact=deal_closed，跳转 home |
| 11 | 刷新页面 | localStorage 状态保持 |

## CRM Tab 联动

- [ ] `/crm?tab=all` 列表来自 store contacts
- [ ] `/crm?tab=pending` 来自 toPendingCards
- [ ] `/crm?tab=progress` 来自 toProgressCards
- [ ] `/crm?tab=closed` 来自 toClosedCards
- [ ] `/crm?tab=none` 来自 toNoneCards

## P1 交互

- [ ] `/icebreaker/:id` matchScore 来自 store
- [ ] `/quota-limit` quota 实时显示，收藏/发名片 Toast
- [ ] Inbox/MeetupDetail 改约 sheet → rescheduleMeetup
- [ ] `/meetup/:id/fail` 重新约见/跳过
- [ ] `/followups` 完成/推进/成交
- [ ] `/activity/switch` switchActivity 后 home 显示新活动
- [ ] `/scan` 5 态 CTA 跳转 + invalid/expired Toast
- [ ] `/profile/edit` updateProfile 后 profile 刷新

## 自动化

```bash
npm run build
npm run audit:phase-3
npm run screenshots:all
```
