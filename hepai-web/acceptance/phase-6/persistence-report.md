# Phase 6.2 SQLite + Prisma 持久化验收报告

**日期：** 2026-05-25  
**阶段：** Phase 6.2 — Stub API 数据持久化（SQLite + Prisma）  
**结论：** **通过（可进入 Phase 6.3 评估）**

---

## 1. 架构摘要

| 层 | 说明 |
|----|------|
| **SQLite** | `server/prisma/dev.db`，Prisma Client 读写 |
| **Repository** | `server/src/repositories/*` + `server/src/mappers/` |
| **Orchestration** | `server/src/utils/state.ts`（async，写路径落库） |
| **Session（内存）** | `token → { userId: 'u0', auth }`；重启后 token 失效，需重新 login |
| **静态/内存** | `meetingPoints`、`scanResults`、AI mock、Bearer token Map |

所有 `wechat-login` 会话共享同一 demo 库（锚定用户 `u0`），不再 per-session `structuredClone(createSeedState())`。

---

## 2. 新增 / 修改文件

| 类型 | 路径 |
|------|------|
| Schema | `server/prisma/schema.prisma` |
| Seed | `server/prisma/seed.ts`（幂等 upsert） |
| DB Client | `server/src/db/client.ts` |
| Mappers | `server/src/mappers/index.ts` |
| Repositories | `server/src/repositories/*.ts` |
| Reset | `server/scripts/db-reset.mjs` |
| 改造 | `server/src/utils/state.ts`、`server/src/routes/*.ts`、`server/src/index.ts` |
| Scripts | `server/package.json`、`hepai-web/package.json`（`server:db:*` 代理） |
| Gitignore | `server/.gitignore`、`hepai-web/.gitignore`（`*.db` 不入库） |

**Prisma Models（10）：** User、UserPrefs、Activity、Recommendation、Favorite、Meetup、Contact、Memo、FollowUp、NotificationPreference

---

## 3. npm 脚本

```bash
# 在 hepai-web 根目录
npm run server:db:push    # prisma db push
npm run server:db:seed     # 幂等 seed
npm run server:db:studio  # Prisma Studio
npm run server:db:reset   # 删库 → push → seed（验收前若 quota/meetup 脏数据可重置）
```

---

## 4. 自动化验收结果

| 命令 | 结果 | 备注 |
|------|------|------|
| `npm run server:build` | **通过** | TypeScript 编译无错 |
| `npm run server:db:push` | **通过** | 创建 `prisma/dev.db` |
| `npm run server:db:seed` | **通过** | 可重复执行 |
| `npm run server:smoke` | **通过** | 8/8 |
| `npm run server:smoke`（**停 server → 再启动后**） | **通过** | 重启后 API 仍可用，DB 数据保留 |
| `npm run acceptance:phase-6-http` | **通过** | 需 `server:dev` + vite `5173` + `.env.local`；**建议先 `server:db:reset`** 避免 quota 用尽 |
| `npm run build` | **通过** | 前端未改 |
| `npm run audit:phase-5` | **通过** |
| `npm run audit:phase-4` | **通过** |

### acceptance 捕获的写路径（持久化到 DB）

- `POST /auth/wechat-login`、`/auth/onboarding`、`/auth/profile/confirm`
- `POST /meetups`、`PATCH /meetups/1/status`、`POST /meetups/1/memo`
- `POST /crm/contacts/c3/mark-progressing`、`/mark-deal-closed`

---

## 5. 手动持久化验证

1. **`server:db:seed`** → 启动 server → **`server:smoke` 通过**
2. **停止 server**（释放 SQLite 锁）→ **再启动** → **`server:smoke` 仍通过**
3. 跑 **`acceptance:phase-6-http`**（`db:reset` 后）→ 创建约见 / 备忘 / CRM 标记 → **重启 server** → 重新 login → DB 中 meetup/memo/contact 状态仍在（共享 u0 世界）

---

## 6. 已知风险与遗留（Phase 6.2 范围外）

| 项 | 说明 |
|----|------|
| **共享单库** | 多浏览器并发写 u0 世界，last-write-wins |
| **Token 仍内存** | 重启需重新 login；业务数据在 DB 保留 |
| **前端双写** | `mockMode=false` 仍 Redux+HTTP 双写；GET 不 hydrate store（Phase 6.1 遗留） |
| **smoke / acceptance 累积** | 多次运行会增加 meetup、消耗 quota；用 `server:db:reset` 恢复 |
| **db:reset 需停 server** | Windows 下 SQLite 文件被占用时 reset 会 EBUSY |
| **acceptance step 6** | `/respond` 仍未稳定捕获（与 6.1 相同，不影响 pass 判定） |

---

## 7. Phase 6.3 就绪条件

- [x] 持久化稳定，核心写路径落库
- [x] 重启后 smoke / acceptance 通过（acceptance 前建议 db:reset）
- [ ] 可选：多用户 auth、Prisma migrate CI、前端 GET hydrate

**结论：Phase 6.2 目标达成，Stub API 已从纯内存演进为 SQLite 持久化，前端与默认 mock 模式未改动。**

---

## 附录：推荐验收命令顺序

```bash
cd hepai-web

# 1. 安装 & 建库
npm install --prefix server
npm run server:db:push
npm run server:db:seed

# 2. 构建
npm run server:build
npm run build

# 3. 运行（两个终端或 dev:all）
npm run server:dev          # :3000
npm run dev                 # :5173 + .env.local

# 4. 验收（脏数据时先停 server 再 reset）
npm run server:db:reset
npm run server:smoke
npm run acceptance:phase-6-http
npm run audit:phase-5
npm run audit:phase-4
```
