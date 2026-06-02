# Phase 4 Service 层完成报告

## 16 项交付清单

| # | 交付物 | 状态 |
|---|--------|------|
| 1 | `src/services/types.ts` — ApiResponse、ServiceDeps | ✅ |
| 2 | `src/services/request.ts` — mockMode、baseURL、request、fallback | ✅ |
| 3 | `src/services/mockAdapter.ts` — 200–500ms 延迟 + request 包装 | ✅ |
| 4 | `src/services/index.ts` — 统一 re-export | ✅ |
| 5 | 8 个 `createXService(deps)` 工厂 | ✅ |
| 6 | `src/hooks/useAppActions.ts` — stateRef + 扁平导出 | ✅ |
| 7 | P0 10 页 + Auth 3 页迁移至 useAppActions | ✅ |
| 8 | P1 8 页迁移（Followups/ActivitySwitch/ProfileEdit/QuotaLimit/Scan/MeetupFail 等） | ✅ |
| 9 | 页面不再 import `data/mock`（crmFigmaMock 展示模板除外） | ✅ |
| 10 | `appReducer.ts` 未改状态机逻辑 | ✅ |
| 11 | `scripts/audit-phase-4.mjs` + `audit:phase-4` script | ✅ |
| 12 | 验收文档（本报告 + flow-check + audit-report） | ✅ |
| 13 | `npm run build` | ✅ 通过 |
| 14 | `npm run audit:phase-4` | ✅ 通过 |
| 15 | `npm run screenshots:all` | ✅ 31/31 |
| 16 | miniprogram 未改动 | ✅（manifest 基线对比） |

---

## 架构边界

```
Pages → useAppActions → createXService(deps) → mockAdapter → request
                              ↓ dispatch              ↓ selectors + getState()
                         appReducer (unchanged)
```

- **写操作**：service 内 `dispatch` 现有 `AppAction`，不复制 `validate*Transition`
- **读操作**：`getState()` + `selectors.ts`，经 `mockAdapter` 模拟延迟
- **stateRef**：`useAppActions` 保证 mock 延迟后 `getState()` 仍为最新 state

---

## request / mockAdapter 设计

| 模块 | 职责 |
|------|------|
| `request.ts` | `mockMode=true`；统一 try/catch → `ApiResponse<T>`；`fallbackResponse` 供读操作降级 |
| `mockAdapter.ts` | 随机 200–500ms 延迟后调用 `request()`；未来可替换为真 HTTP |
| `ApiError` | service 可抛出的业务错误类 |

---

## 8 个 Domain Service 方法表

### authService

| 方法 | 类型 | dispatch / 读 |
|------|------|---------------|
| login | 写 | LOGIN |
| completeOnboarding | 写 | COMPLETE_ONBOARDING |
| confirmProfile | 写 | CONFIRM_PROFILE |
| getCurrentUser | 读 | getState().currentUser |
| updateProfile | 写 | UPDATE_PROFILE |
| logout | 写 | HYDRATE 空态 |
| resetMockSession | 写 | resetToSeed + HYDRATE |

### matchService

| 方法 | 类型 | 说明 |
|------|------|------|
| getRecommendations | 读 | selectors.getRecommendations |
| getUserDetail | 读 | getUserById |
| favoriteUser / unfavoriteUser | 写 | FAVORITE_USER / UNFAVORITE_USER |
| exchangeCard | 写 | 发名片 mock |
| getIcebreakers | 读 | 委托 aiService |
| getQuota / canCreateMeetup | 读 | state.quota + appReducer helper |

### meetupService

| 方法 | dispatch action |
|------|-----------------|
| createMeetupCard | CREATE_MEETUP |
| acceptMeetup / rejectMeetup | ACCEPT / REJECT |
| rescheduleMeetup | RESCHEDULE |
| startFinding | START_FINDING |
| confirmArrived / confirmMet | CONFIRM_ARRIVED / CONFIRM_MET |
| markMissed | MARK_MISSED |
| cancelMeetup | CANCEL |
| getMeetupInbox / getMeetupDetail | selectors 读 |
| getRecognitionCode / getMeetingPoints | mock 读 |

### crmService

saveMemo、updateContactStatus、markProgressing、markDealClosed、markNoNeed、createFollowUp、updateFollowUp、markFollowUpDone、getContacts、getContactDetail、getFollowUps

### activityService

getActivities、getCurrentActivity、switchActivity（SWITCH_ACTIVITY）、getActivityDetail

### scanService

resolveScanResult + handleCardScan / handleActivityScan / handleMeetupScan / handleInvalidScan / handleExpiredScan → 返回 `{ route }`

### aiService

getIcebreakers（唯一引用 `ICEBREAKERS`）、mockParseProfile、enhanceMatchReason

### notificationService

mockSubscribe、getSubscribeStatus、mockSendNotification、mockRejectSubscribe（module-level mock 态）

---

## useAppActions 设计

- 从 `useAppStoreApi()` 取 `{ state, dispatch }`
- `stateRef.current = state` 每次 render 同步
- `useMemo` 稳定 `deps` 与 8 个 service 实例
- **扁平导出**全部常用方法，页面解构即用

页面调用模式：

```typescript
const { acceptMeetup } = useAppActions()
const res = await acceptMeetup(meetupId)
if (!res.success) {
  toast.show(res.error ?? '操作失败')
  return
}
```

---

## 页面迁移表

| 页面 | 迁移方式 |
|------|----------|
| Login / Onboarding / ProfileConfirm | authService 方法 |
| CardDetail | favoriteUser / unfavoriteUser |
| MeetupSend | createMeetupCard + canCreateMeetup |
| Inbox | accept/reject/cancel/reschedule |
| MeetupDetail | reschedule/cancel + getIcebreakers |
| FindMode | startFinding / confirmMet |
| Memo | saveMemo |
| Crm / ContactDetail / Followups | crmService |
| ActivitySwitch | switchActivity |
| ProfileEdit | updateProfile |
| QuotaLimit | favoriteUser |
| Scan | handle*Scan → navigate |
| MeetupFail | markMissed |
| **只读（仍用 useAppStore + selectors）** | Home、Match、Profile、Icebreaker |

Enterprise / Organizer 保持静态，未强制 service。

---

## 状态流转保障（与 Phase 3 一致）

1. 收藏 → `favorited`
2. 发约见 → `meetup_sent` + meetup `pending`
3. 同意 → `meetup_confirmed` + `accepted`
4. 找人 → `finding`
5. 碰面 → `met`
6. 备忘 → `follow_pending` + followUp
7–9. progressing / deal_closed / no_need
10. `hepai-app-state-v1` localStorage 持久化

---

## 自动化验收

```bash
npm run build          # ✅ 2026-05-25
npm run audit:phase-4  # ✅ PASSED
npm run screenshots:all # ✅ 31/31
```

---

## 遗留与 Phase 5 准入

| 项 | 说明 |
|----|------|
| 真 API | `mockMode=false` + `request()` fetch 路径预留 |
| Icebreaker 页 | 仍用本地 TOPICS 常量展示（matchScore 来自 store）；`getIcebreakers` 已在 MeetupDetail 使用 |
| Home/Match | 可选经 hook 调 `getQuota`，当前 selectors 只读已满足 |
| miniprogram | 未改动，manifest 基线锁定 |

**可进入 Phase 5**：Service 边界已建立，页面写操作已收敛至 `useAppActions`，store 核心未变。
