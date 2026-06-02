# 和拍 Pro — 演示脚本

面向作品集展示、技术路演与客户 demo 的操作指南。

---

## 1. 三十秒项目介绍

> **和拍 Pro** 是一款面向会议与活动场景的 AI 商务社交产品。参会者可以在活动内获得 AI 匹配推荐，发起线下约见，通过「找人模式」完成现场相认，会后填写商业备忘，并在 CRM 中跟进合作进展。  
>  
> 本仓库是 **Web/H5 全栈演示版**：默认纯前端 Mock 即可完整演示；也支持切换为 Express + SQLite 的真实 HTTP 模式，展示持久化与前后端分离架构。

**目标用户：** 展会、峰会、闭门会等需要高效建联的商务人群。  
**技术亮点：** 双模式 Service 层、Redux 风格 Store、Prisma 持久化、自动化 acceptance 验收。

---

## 2. 三分钟演示路径（Mock 模式）

**前置：** `npm install && npm run dev`，打开 `http://127.0.0.1:5173`  
**建议：** Profile 页「重置演示数据」或清空 LocalStorage `hepai-app-state-v1`

| 时间 | 步骤 | 路由 | 讲解要点 |
|------|------|------|----------|
| 0:00 | 登录 | `/login` | mock 微信登录，无需后端 |
| 0:20 | 入驻 | `/onboarding` → `/onboarding/confirm` | AI 生成商务画像（mock） |
| 0:45 | 首页 | `/home` | 剩余约见卡、待确认、任务概览 |
| 1:00 | 匹配 | `/match` → `/card/u1` | 推荐列表、匹配理由 |
| 1:20 | 约见 | `/meetup/send/u1` | 消耗配额，进入收件箱 |
| 1:35 | 收件箱 | `/inbox` | 同意见面，状态流转 |
| 1:50 | 找人 | `/meetup/1/find` | 线下相认、确认碰面 |
| 2:15 | 备忘 | `/meetup/1/memo` | 商业备忘，保存后跳 CRM |
| 2:35 | CRM | `/crm` → `/contact/c3` | 标记推进中 / 成交 |
| 2:50 | 收尾 | `/home` | 任务与统计更新 |

**可选 10 秒加分项：** 打开 `/scan?type=card` 展示扫码入口（五态之一）。

---

## 3. 五分钟演示路径（HTTP + SQLite）

**前置：**

```powershell
Copy-Item .env.local.example .env.local
npm run server:db:push
npm run server:db:seed
npm run dev:all
```

| 时间 | 步骤 | 讲解要点 |
|------|------|----------|
| 0:00–2:50 | 同 Mock 三分钟路径 | 强调 Network 面板有 `/api/v1` 请求 |
| 2:50–3:20 | **F5 刷新** | inbox / CRM / quota 从 SQLite hydrate 恢复 |
| 3:20–3:50 | DevTools → Application | 对比：HTTP 模式业务数据在 server DB，非仅 LocalStorage |
| 3:50–4:20 | 重启 server，重新 login | 说明 token 内存态；**业务数据仍在 DB** |
| 4:20–4:50 | `npm run server:db:studio`（可选） | 展示 Meetup / Contact / Memo 表数据 |
| 4:50–5:00 | 总结双模式 | mock 演示 vs 全栈持久化 |

---

## 4. 作品集讲解重点

1. **产品闭环完整** — 从匹配到 CRM 的单链路，不是 isolated 页面集合
2. **双模式架构** — 同一套 UI 与 Service，mock / HTTP 可切换，便于 demo 与开发
3. **分层清晰** — Pages → useAppActions → Services → Store / HTTP
4. **可验证** — build + audit + smoke + acceptance 脚本，非「只能手动点」
5. **Figma 对齐** — Phase 2.6 UI 参考与截图回归（31 页）
6. **工程化文档** — API 契约、分阶段 acceptance 报告、本演示脚本

---

## 5. 技术讲解重点

### 前端

- **Store：** Context + useReducer，`SYNC_FROM_SERVER` 合并 server 快照
- **Persistence：** mock 模式 LocalStorage；HTTP 模式 hydrate + 写后 refresh
- **Service 边界：** 页面只调 `useAppActions`，不 direct fetch / dispatch
- **`request.ts`：** `mockMode` 分支 — mock handler vs `httpClient`

### 后端

- **Express Stub：** REST 对齐 [`phase-5/api-contract.md`](phase-5/api-contract.md)
- **Repository 层：** Prisma Client 隔离路由与 DB
- **Shared demo world：** 所有 session 锚定 u0，简化 demo

### 数据流（HTTP 模式）

```
User Action → useAppActions → Service (HTTP POST/PATCH)
  → Express Route → Repository → SQLite
  → afterWriteRefresh (GET) → SYNC_FROM_SERVER → UI re-render
```

---

## 6. 产品亮点

| 亮点 | 说明 |
|------|------|
| 会议场景闭环 | 活动内匹配 → 线下约见 → 会后备忘 → CRM，贴合 B2B 社交 |
| 找人模式 | 线下相认 + 到达/碰面确认，区别于纯线上社交 |
| 扫码多入口 | 名片 / 活动 / 约见 / 无效 / 过期 五态，含错误态 UX |
| 约见配额 | 稀缺性设计，QuotaLimit + 收藏机制 |
| CRM 跟进 | 推进中 / 成交 / 暂不需要 + 待办任务列表 |
| AI 辅助（mock） | 画像生成、破冰话题 — 预留真实 AI 接入点 |

---

## 7. 当前版本限制 — 如何解释

向面试官或客户说明时，建议坦诚 + 强调「架构已预留」：

| 限制 | 推荐话术 |
|------|----------|
| 未接真实微信 | 「登录为 mock，但 auth service 与 token 注入路径已按生产形态实现，换 OAuth 即可。」 |
| 未接真实 AI | 「破冰与画像为静态 mock，API 契约与 `/ai/*` 路由已就绪，可接 OpenAI / 国内大模型。」 |
| 未部署云 DB | 「当前 SQLite 便于本地 demo；Prisma schema 与 repository 层可直接迁 Postgres。」 |
| Token 内存态 | 「演示版 server 重启需 re-login；生产会用 Redis 或 JWT + refresh token。」 |
| 部分静态数据 | 「meetingPoints、scan 部分结果为 seed；核心业务流程数据已持久化。」 |

**结论句：** 「这是一个可运行的产品原型 + 可扩展的全栈骨架，不是纯静态稿。」

---

## 附录：扫码五态快速演示

| type | URL | 预期 |
|------|-----|------|
| card | `/scan?type=card` | CTA → `/card/u1` |
| activity | `/scan?type=activity` | CTA → `/activity/switch` |
| meetup | `/scan?type=meetup` | CTA → `/meetup/1/find` |
| invalid | `/scan?type=invalid` | 停留 invalid，不跳 card |
| expired | `/scan?type=expired` | 停留 expired |

## 附录：重置演示数据

- **Mock：** Profile →「重置演示数据」，或控制台 `localStorage.removeItem('hepai-app-state-v1')`
- **HTTP：** 停 server → `npm run server:db:reset` → 再 `server:db:seed` → 重启
