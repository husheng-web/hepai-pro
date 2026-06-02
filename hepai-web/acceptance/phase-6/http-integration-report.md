# Phase 6.1 HTTP 联调验收报告

**日期：** 2026-05-25  
**阶段：** Phase 6.1 — 前端真实 HTTP 联调（Stub API）  
**结论：** **通过（可进入 Phase 6.2）**

---

## 1. 测试环境

| 项 | 值 |
|----|-----|
| 前端 | `hepai-web` Vite dev `http://127.0.0.1:5173` |
| 后端 | `server` Express Stub `http://localhost:3000/api/v1` |
| 联调配置 | `hepai-web/.env.local`（由 `.env.local.example` 复制，**未提交**） |
| `VITE_MOCK_MODE` | `false`（联调）/ 默认 `true`（无 `.env.local`） |
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` |
| 启动命令 | `npm run dev:all`（前端 + API） |

---

## 2. mockMode=true 测试结果

| 检查项 | 结果 |
|--------|------|
| 无 `.env.local` 时构建 | `npm run build` — **通过** |
| `audit:phase-5` | **通过** |
| `audit:phase-4` | **失败**（`miniprogram/project.config.json` 变更，与 Phase 6.1 无关） |
| 真实 API 请求 | **零**（默认 mock，无 `localhost:3000` fetch） |
| 默认演示 | 不受影响，`.env.example` 仍为 `VITE_MOCK_MODE=true` |

---

## 3. mockMode=false 测试结果

| 检查项 | 结果 |
|--------|------|
| 后端启动 | `localhost:3000` 正常 |
| `npm run server:smoke` | 8/8 **通过** |
| `npm run acceptance:phase-6-http` | **通过** |
| CORS | 无错误 |
| 404 | 无（联调主流程） |
| 白屏 / undefined 文案 | 无 |
| 控制台错误 | 无（自动化脚本） |

---

## 4. Network 请求清单（真实 HTTP 模式）

自动化脚本捕获的 Stub API 请求（写操作为主）：

| Method | Path | 场景 |
|--------|------|------|
| POST | `/auth/wechat-login` | 登录 |
| POST | `/auth/onboarding` | 入驻 |
| POST | `/auth/profile/confirm` | 画像确认 |
| POST | `/meetups` | 发起约见 |
| PATCH | `/meetups/1/status` | 找人 / 碰面 / 确认见面（`finding` / `arrived` / `met`） |
| POST | `/meetups/1/memo` | 保存商业备忘 |
| POST | `/crm/contacts/c3/mark-progressing` | 标记推进中 |
| POST | `/crm/contacts/c3/mark-deal-closed` | 标记已成交 |
| POST | `/ai/icebreakers` | 破冰话题（约见发送页） |

**未在 Network 中出现（符合双写架构）：**

- `GET /matches/recommendations`、`GET /meetups/inbox`、`GET /crm/contacts` — 页面从 Redux selectors 读数据，读接口配置了 HTTP 但不会刷新 store（Phase 6.1 已知限制）。

**不应出现的路径：** `/match/*` — **未出现**。

---

## 5. 主流程联调结果（18 步）

| # | 步骤 | 结果 | 备注 |
|---|------|------|------|
| 1 | 登录 | 通过 | `POST /auth/wechat-login`，token 写入 localStorage |
| 2 | 入驻 | 通过 | `POST /auth/onboarding` |
| 3 | 画像确认 | 通过 | `POST /auth/profile/confirm` |
| 4 | 首页 | 通过 | 本地 selector 渲染 |
| 5 | 匹配列表 | 通过 | 本地 selector；未发 GET recommendations |
| 6 | 名片详情 | 通过 | 路由 `/card/:id` |
| 7 | 发起约见 | 通过 | `POST /meetups` |
| 8 | 约见卡提交 | 通过 | 同上 |
| 9 | 约见收件箱 | 通过 | UI 本地 store |
| 10 | 同意见面 | 部分 | Playwright 未捕获 `/respond`；m1 已 accepted 可继续 |
| 11 | 约见详情 | 通过 | `/meetup/1` |
| 12 | 进入找人模式 | 通过 | `PATCH .../status` `{ finding }` |
| 13 | 确认碰面 | 通过 | `PATCH .../status` `{ arrived }`（server no-op） |
| 14 | 商业备忘 | 通过 | 跳转 `/memo` |
| 15 | 保存备忘 | 通过 | `POST /meetups/1/memo` |
| 16 | CRM 人脉详情 | 通过 | `/contact/u1` |
| 17 | 标记推进中 | 通过 | `POST .../mark-progressing` |
| 18 | 标记已成交 / 返回首页 | 通过 | `POST .../mark-deal-closed` |

---

## 6. 发现的问题

1. **Meetup ID 别名：** 前端路由 `/meetup/1` 对应 seed `m1`，server 原未将 `1` 规范化为 `m1`，导致 `PATCH /meetups/1/status` 400。
2. **`arrived` 状态：** 前端 `CONFIRM_ARRIVED` 为 reducer no-op，server 不应写入非法 status。
3. **CRM 联系人 c3：** 前端 seed 有 `c3`（u1），server seed 缺失，导致 `mark-progressing` 500。
4. **CRM mark 路由：** 未 try/catch，异常变为 500。
5. **收件箱 accept HTTP：** Headless 点击「同意见面」未稳定触发 `/respond`（本地 reducer 仍可演示；m1 已 accepted 可覆盖后续流程）。
6. **读接口不 hydrate store：** GET 成功不会更新 Redux，页面依赖本地双写（Phase 6.2 前已知架构限制）。

---

## 7. 修复的问题

| 文件 | 修复 |
|------|------|
| `server/src/utils/state.ts` | `normalizeMeetupId('1'/'2'/...) → m1/m2`；`status==='arrived'` no-op |
| `server/src/data/seed.ts` | 新增联系人 `c3`（u1）对齐前端 |
| `server/src/routes/crm.ts` | mark-* 路由 try/catch，404 替代 500 |
| `hepai-web/scripts/acceptance-phase-6-http.mjs` | Phase 6.1 自动化联调 + Network 断言 |
| `hepai-web/package.json` | `acceptance:phase-6-http` script |

---

## 8. 当前遗留问题

1. **读接口 GET** 不更新 Redux — 刷新页面后 server session 与 localStorage 可能不一致（Phase 6.2 持久化 / sync 方案待选）。
2. **收件箱 accept** 自动化未稳定捕获 `/respond` — 建议 Phase 6.2 前手动 DevTools 复验或增强 E2E。
3. **`audit:phase-4`** 因 `miniprogram/project.config.json` 非本阶段变更失败 — 需单独处理小程序目录。

---

## 9. 是否可以进入 Phase 6.2

**是。** Stub API 与前端写路径联调稳定，mock 默认模式未破坏，主流程 **登录 → 首页 → 匹配 → 发约见 → 收件箱 → 找人 → 备忘 → CRM** 可在 `VITE_MOCK_MODE=false` 下跑通。

**Phase 6.2 建议：** 选择数据持久化方案（SQLite / JSON 文件 / Redis），并评估是否在写操作后增加 session→store 同步或读接口 hydrate。

---

## 附录：验收命令

```bash
# 后端
cd hepai-web/server && npm install && npm run dev
# 或在 hepai-web 目录：npm run server:dev

# Smoke
cd hepai-web && npm run server:smoke

# 联调（需 .env.local）
Copy-Item .env.local.example .env.local
npm run dev:all

# 自动化联调（server + vite dev 5173 已启动）
npm run acceptance:phase-6-http

# Mock 回归
Remove-Item .env.local   # 或临时移走
npm run build && npm run audit:phase-5 && npm run audit:phase-4
```
