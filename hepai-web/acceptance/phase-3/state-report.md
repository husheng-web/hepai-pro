# Phase 3 State 快照对比

## 初始 state（buildInitialState 种子）

| 字段 | 值 |
|------|-----|
| auth.loggedIn | false |
| auth.onboardingDone | false |
| auth.profileConfirmed | false |
| quota | used=2, total=5 |
| meetups | m1–m4（mock.ts） |
| contacts | c1–c7 |
| followUps | mock FOLLOWUPS |
| memos | [] |
| recommendations | 按 matchScore 排序的 user ids |

## 主流程完成后预期 state 变化

| 动作 | meetup | contact | 其他 |
|------|--------|---------|------|
| login | — | — | auth.loggedIn=true |
| completeOnboarding | — | — | auth.onboardingDone=true |
| confirmProfile | — | — | auth.profileConfirmed=true |
| createMeetupCard | pending 新建 | meetup_sent | quota.used+1 |
| acceptMeetup | accepted | meetup_confirmed | — |
| startFinding | finding | finding | — |
| confirmMet | met | met | — |
| saveMemo | — | follow_pending | +memo, +followUp(todo) |
| markProgressing | — | progressing | — |
| markDealClosed | — | deal_closed | followUp=closed |

## localStorage

- Key: `hepai-app-state-v1`
- version: 1
- 每次 reducer 更新后自动 saveState
- resetMockData() / clear key 回退种子

## 验证方法

1. 完成主流程后 DevTools → Application → Local Storage 查看 JSON
2. 刷新页面确认状态保持
3. 对比 contacts/meetups/followUps 数组长度与 status 字段
