# 和拍 Pro / Hepai Pro

AI 商务社交 Web/H5 演示项目 — 会议人脉匹配、线下约见、商业备忘与 CRM 跟进闭环。

---

## 项目定位

和拍 Pro 面向**会议 / 活动场景**的商务社交产品原型，覆盖：

- **AI 商务社交** — 画像生成、匹配推荐、破冰话题（mock）
- **会议人脉匹配** — 活动内推荐、约见配额、收藏
- **线下约见** — 发起约见、收件箱确认、找人模式、碰面确认
- **商业备忘** — 约见后记录合作意向与跟进事项
- **CRM 跟进** — 人脉列表、推进中 / 成交 / 暂不需要、待办任务

---

## 核心流程

```
匹配 → 约见 → 找人 → 备忘 → CRM
```

| 阶段 | 典型页面 | 说明 |
|------|----------|------|
| 匹配 | `/match` → `/card/:id` | 查看推荐、进入名片详情 |
| 约见 | `/meetup/send/:id` → `/inbox` | 发起约见卡、对方确认 |
| 找人 | `/meetup/:id/find` | 线下相认、确认到达与碰面 |
| 备忘 | `/meetup/:id/memo` | 填写商业备忘并保存 |
| CRM | `/crm` → `/contact/:id` | 标记推进中 / 成交、跟进任务 |

完整手动验收步骤见 [`acceptance/phase-4/flow-check.md`](acceptance/phase-4/flow-check.md)。  
路演演示脚本见 [`acceptance/demo-script.md`](acceptance/demo-script.md)。

---

## 技术栈

| 层 | 技术 |
|----|------|
| 前端框架 | React 19 + TypeScript |
| 构建 | Vite 8 |
| 路由 | React Router 7 |
| 状态 | React Context + useReducer（Redux 风格） |
| Mock 持久化 | LocalStorage（`hepai-app-state-v1`） |
| 后端 Stub | Express 4（`server/`） |
| ORM | Prisma 6 |
| 数据库 | SQLite（本地 `server/prisma/dev.db`） |

---

## 项目目录

```
hepai-web/
├── src/                    # 前端源码
│   ├── pages/              # 页面组件（Login、Home、Match、Crm 等 21+ 页）
│   ├── services/           # 领域 Service（auth/match/meetup/crm/scan/ai/notification）
│   ├── store/              # App Store、reducer、selectors、persistence
│   ├── hooks/              # useAppActions、useHydrateApp
│   └── data/               # Mock 种子数据
├── server/                 # Express Stub API + Prisma
│   ├── prisma/             # schema.prisma、seed.ts（dev.db 不提交）
│   └── src/                # routes、repositories、mappers
├── acceptance/             # 各阶段验收报告与演示脚本
├── scripts/                # audit、截图、acceptance 自动化脚本
└── package.json
```

---

## 启动方式

### 1. 默认 Mock 前端（推荐演示）

无需后端，数据存 LocalStorage，`mockMode=true` 为默认。

```bash
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:5173`。

### 2. 本地后端 + SQLite

```bash
npm install --prefix server
npm run server:db:push
npm run server:db:seed
npm run server:dev
```

API 默认 `http://localhost:3000/api/v1`。

### 3. 前后端一起启动

```bash
npm run dev:all
```

同时启动 Vite（5173）与 Express（3000）。

### 4. 真实 HTTP 模式（mockMode=false）

复制环境变量后启动前后端：

**Windows (PowerShell):**

```powershell
Copy-Item .env.local.example .env.local
npm run dev:all
```

**macOS / Linux:**

```bash
cp .env.local.example .env.local
npm run dev:all
```

`.env.local` 内容示例：

```
VITE_MOCK_MODE=false
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_MOCK_FALLBACK=true
```

> `.env.local` **不要提交 Git**。首次 HTTP 模式前需执行 `server:db:push` 与 `server:db:seed`。

---

## 数据库说明

| 项 | 说明 |
|----|------|
| 数据库文件 | `server/prisma/dev.db` — **不提交**，已在 `.gitignore` |
| Schema | `server/prisma/schema.prisma` — **提交** |
| Seed | `server/prisma/seed.ts` — 幂等 upsert，可重复运行 |
| 重置 | `npm run server:db:reset` — 删库 → push → seed |

**注意：** Windows 下 SQLite 文件被 server 占用时无法 reset。请先停止 `server:dev`，再执行 reset。

Prisma Studio：`npm run server:db:studio`

---

## 验收命令

在 `hepai-web/` 根目录执行：

```bash
npm run build
npm run audit:phase-4
npm run audit:phase-5
npm run server:smoke
npm run acceptance:phase-6-http
npm run acceptance:phase-6-persistence
```

可选：`npm run server:build`（后端 TypeScript 编译）

**HTTP 验收前建议：** 停 server → `npm run server:db:reset` → `npm run dev:all`（避免 quota / meetup 脏数据）

最终封版报告：[`acceptance/final-delivery-report.md`](acceptance/final-delivery-report.md)

---

## 演示路径

### Mock 演示（默认，约 3 分钟）

1. 清空 LocalStorage 或使用 Profile「重置演示数据」
2. `/login` → 微信登录（mock）
3. `/onboarding` → 生成画像 → `/onboarding/confirm` 确认
4. `/home` → `/match` → 名片 → 发送约见
5. `/inbox` 同意见面 → `/meetup/:id` → 找人模式 → 确认碰面
6. `/meetup/:id/memo` 保存备忘 → `/crm` 标记推进 / 成交

扫码 5 态：`/scan?type=card|activity|meetup|invalid|expired`

### HTTP + SQLite 演示（约 5 分钟）

1. 配置 `.env.local`（见上）
2. `npm run server:db:push && npm run server:db:seed`
3. `npm run dev:all`
4. 走同上主流程 — 写操作经 HTTP 落 SQLite
5. **F5 刷新** — hydrate 从 server 恢复 inbox / contacts / quota
6. **重启 server** — 业务数据保留，需重新 login（token 内存态）

详细话术见 [`acceptance/demo-script.md`](acceptance/demo-script.md)。

---

## 当前限制

本版本为**封版演示 / 作品集**用途，以下能力 intentionally 未接入：

| 限制 | 说明 |
|------|------|
| 微信登录 | mock 登录，无真实 OAuth |
| AI | 破冰话题 / 画像解析为静态 mock，无 LLM 调用 |
| 云数据库 | 仅本地 SQLite，未部署 Postgres / 云 DB |
| Session | Bearer token 存 server 内存，重启需 re-login |
| 静态数据 | `meetingPoints`、`scanResults`、部分 AI 响应仍为 seed / mock |
| 通知 | subscribe / send 为 mock API；前端未 hydrate 通知偏好 |
| ContactDetail | 部分展示字段仍合并 Figma 静态数据 |

API 契约设计稿：[`acceptance/phase-5/api-contract.md`](acceptance/phase-5/api-contract.md)

---

## 相关文档

- 启动与关闭（中文）：[`../wenjian/启动和关闭项目.md`](../wenjian/启动和关闭项目.md)
- Phase 4 主流程清单：[`acceptance/phase-4/flow-check.md`](acceptance/phase-4/flow-check.md)
- 最终交付报告：[`acceptance/final-delivery-report.md`](acceptance/final-delivery-report.md)
