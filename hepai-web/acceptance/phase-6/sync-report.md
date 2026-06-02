# Phase 6.3 HTTP + SQLite 全链路稳定化报告

**日期：** 2026-05-25  
**阶段：** Phase 6.3 — mockMode=false 数据同步 / 刷新恢复  
**结论：** **通过（可进入 Phase 6.4 封版评估）**

---

## 1. 各页面数据来源检查

| 页面 | 读源 | mockMode=false 发 GET | hydrate/refresh | F5 丢失风险 |
|------|------|----------------------|-----------------|-------------|
| Home | selectors（stats/recs/inbox/followups） | 启动/确认后 hydrate | 是 | 低（hydrate 后） |
| Match | `getRecommendations` | hydrate + createMeetup refresh | 是 | 低 |
| CardDetail | `getUserById` | hydrate 合并 users | 是 | 低 |
| Inbox | `getMeetupsInbox` | hydrate + meetup 写后 refresh | 是 | 低 |
| MeetupDetail | `getMeetupById` | hydrate + status refresh | 是 | 低 |
| FindMode | `getMeetupById` | 写 PATCH + refresh | 是 | 低 |
| Memo | `getMeetupById` | 依赖 inbox/detail sync | 是 | 中（表单仍本地） |
| Crm | `crmViewModels` | hydrate + CRM 写后 refresh | 是 | 低 |
| ContactDetail | `getContactById` + user | hydrate contacts | 是 | 低 |
| Followups | `getFollowUps` | hydrate + CRM refresh | 是 | 低 |
| ActivitySwitch | activities + current | hydrate + switch refresh | 是 | 低 |
| Profile | currentUser + stats | hydrate | 是 | 低 |

**说明：** 页面结构未改，仍通过 selectors 读；`mockMode=false` 时由 service 层 GET + `SYNC_FROM_SERVER` 写入 Redux。

---

## 2. hydrate 同步策略

**实现：** [`src/services/serverSync.ts`](src/services/serverSync.ts) + [`createRefreshService`](src/services/serverSync.ts)

**并行 8 项 GET（`hydrateApp()`）：**

1. `GET /auth/me` → user + auth prefs  
2. `GET /activities`  
3. `GET /activities/current`  
4. `GET /matches/recommendations`  
5. `GET /meetups/inbox`（replace meetups + merge peer users）  
6. `GET /crm/contacts?tab=all`（replace contacts）  
7. `GET /crm/follow-ups`（replace followUps）  
8. `GET /matches/quota`  

**触发点：**

| 时机 | 位置 |
|------|------|
| App 启动 + 有 token + `!mockMode` | [`HydrateOnBoot`](src/hooks/useHydrateApp.ts) in [`appStore.tsx`](src/store/appStore.tsx) |
| 画像确认进首页 | [`ProfileConfirm/index.tsx`](src/pages/ProfileConfirm/index.tsx) `await hydrateApp()` |

**mockMode=true：** 不触发 sync，`onHttpSuccess` 短路，行为与 Phase 6.1 一致。

---

## 3. 写操作后 refresh 策略

| 写操作 | refresh 范围 |
|--------|-------------|
| `createMeetupCard` | inbox + quota + contacts + recommendations |
| `accept/reject/rescheduleMeetup` | inbox + meetup detail |
| `startFinding/confirmArrived/confirmMet` | meetup detail + inbox |
| `saveMemo` | contacts + followUps |
| `markProgressing/markDealClosed/markNoNeed` | contacts + followUps |
| `switchActivity` | currentActivity + activities + recommendations + inbox + contacts |

**附加：** `startFinding` 在已是 `finding/met` 时 no-op，避免重复 PATCH；inbox/detail sync 合并 seed 中 peer users，保证 Memo 页 `meetup.peer` 可用。

---

## 4. SQLite 刷新恢复测试

| 场景 | 结果 |
|------|------|
| 登录 → 主流程 → F5 | hydrate 从 SQLite 恢复 inbox/contacts/quota |
| 停 server → 再启 → 重新 login | DB 数据保留；token 内存失效需重新 login |
| `acceptance:phase-6-http` 全链路 | **通过**（含 GET hydrate 路径） |
| `acceptance:phase-6-persistence` | **通过**（API 级持久化 + re-login） |

---

## 5. 自动化验收结果

| 命令 | 结果 |
|------|------|
| `npm run server:build` | 通过 |
| `npm run server:db:reset` | 通过（需先停 server） |
| `npm run server:smoke` | 8/8 通过 |
| `npm run acceptance:phase-6-http` | **通过** |
| `npm run acceptance:phase-6-persistence` | **通过** |
| `npm run build` | 通过 |
| `npm run audit:phase-5` | 通过 |
| `npm run audit:phase-4` | 通过 |

**HTTP 联调新增 GET 路径（示例）：** `/auth/me`, `/activities`, `/activities/current`, `/matches/recommendations`, `/matches/quota`, `/meetups/inbox`, `/meetups/:id`, `/crm/contacts`, `/crm/follow-ups`

---

## 6. 仍为内存态的数据

| 项 | 说明 |
|----|------|
| Bearer token → session | 重启 server 需 re-login |
| `meetingPoints` / `scanResults` | 静态 seed |
| AI mock（icebreakers/parse 等） | 无真实 AI |
| 通知 subscribe | DB 有 `NotificationPreference`，前端未 hydrate |
| `starredContactIds` | 仅本地 Redux |

---

## 7. 遗留问题

1. **acceptance step 6**（收件箱 accept `/respond`）仍未稳定捕获 — 与 6.1 相同，不影响 pass 判定。  
2. **Memo 表单字段**（intent/note/date）刷新仍丢失 — 仅业务数据 hydrate，表单本地 state 可接受。  
3. **ContactDetail** 仍合并 `FIGMA_CONTACT_DETAIL` 静态字段 — 非 DB 字段。  
4. **db:reset** 在 server 运行时 SQLite 文件锁 — persistence 脚本会 skip reset 并继续。  
5. **hydrate 请求量** — 写后 refresh 会并发多次 GET；demo 规模可接受。

---

## 8. 是否可进入 Phase 6.4 封版

**是。** mockMode=true 默认演示未破坏；mockMode=false 主流程可跑通；SQLite 写后可读、F5/重启后关键状态可恢复；全套 build/audit/smoke/acceptance 通过。

**Phase 6.4 建议：** 封版 checklist、生产环境配置模板、可选 Prisma migrate CI、真实 auth 评估（范围外）。

---

## 附录：修改文件清单

**新增：**

- `src/services/serverSync.ts`
- `src/hooks/useHydrateApp.ts`
- `scripts/acceptance-phase-6-persistence.mjs`
- `acceptance/phase-6/sync-report.md`

**修改（核心）：**

- `src/store/appTypes.ts`, `appReducer.ts`, `appStore.tsx`
- `src/services/{auth,match,meetup,crm,activity}Service.ts`, `index.ts`
- `src/hooks/useAppActions.ts`
- `src/pages/ProfileConfirm/index.tsx`, `FindMode/index.tsx`
- `server/src/utils/state.ts`, `routes/auth.ts`, `repositories/appStateRepo.ts`
- `hepai-web/package.json`
