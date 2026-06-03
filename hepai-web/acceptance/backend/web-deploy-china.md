# hepai-web 国内 Web 上线方案设计

**版本：** 技术路线收口（网页版主前端）  
**状态：** 设计文档 — Phase 1 可立即执行静态部署  
**关联：** [`cloudbase-design.md`](./cloudbase-design.md)、[`api-contract-next.md`](./api-contract-next.md)

**路线约定：**

| 项 | 决策 |
|----|------|
| 主前端 | **hepai-web**（唯一产品 UI） |
| 暂停 | Taro 迁移、旧 `miniprogram` 原生 UI 开发 |
| 保留 | `miniprogram/cloudfunctions`、`miniprogram/cloudbase`（后端） |
| 国内部署首选 | **腾讯云 CloudBase 静态网站托管** |
| 后端首选 | **CloudBase 云函数 + 云数据库**（已设计/已实现） |

---

## 一、hepai-web 构建可行性（已验证）

### 1.1 `npm run build`

| 检查项 | 结果 |
|--------|------|
| `tsc -b && vite build` | **通过**（本地已跑通） |
| 输出目录 | `hepai-web/dist/` |
| 入口 | `dist/index.html` |
| JS/CSS | `dist/assets/index-*.js`、`index-*.css` |
| 静态资源 | `dist/assets/figma/**`、`dist/favicon.svg` 等 |

### 1.2 静态资源路径

- Vite 默认 `base: '/'`，构建产物中引用为 `/assets/...`、`/favicon.svg`。
- 源码中 Figma 资源使用绝对路径 `/assets/figma/...`（`public/` 目录），与根域名部署兼容。
- **注意：** 若部署到子路径（如 `https://domain.com/app/`），需增加 `vite.config.ts` 的 `base: '/app/'`，当前方案按 **根路径部署** 设计。

### 1.3 React Router 刷新 404

- 当前使用 **`BrowserRouter`**（`src/main.tsx`），路径形如 `/home`、`/meetup/m1`。
- 纯静态托管下，直接刷新子路径会向服务器请求 `/home`，若无回退规则则 **404**。

**CloudBase 静态网站托管处理（推荐）：**

在云开发控制台 → 静态网站托管 → 基础配置：

| 配置项 | 值 |
|--------|-----|
| 索引文档 | `index.html` |
| 错误文档 | **`index.html`**（SPA 回退，与索引相同） |

等价于 Nginx `try_files $uri /index.html`。

**备选（不推荐改代码）：** 改用 `HashRouter`，URL 带 `#`，无需服务器回退，但链接不美观。

### 1.4 环境变量（Vite）

构建时注入，前缀必须为 `VITE_`：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `VITE_MOCK_MODE` | `true` | `true` 时仅本地 mock，不发网络请求 |
| `VITE_MOCK_FALLBACK` | `true` | 真实请求失败时是否回退 mock |
| `VITE_CLOUDBASE_ENABLED` | `false` | 是否走 CloudBase 通道 |
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | HTTP 回退 / 未来 HTTP 网关 |
| `VITE_AI_API_BASE_URL` | 空 | AI 后端（Phase 3+，本轮可空） |

**Phase 2 拟新增（尚未实现）：**

| 变量 | 说明 |
|------|------|
| `VITE_CLOUDBASE_ENV_ID` | 云环境 ID |
| `VITE_CLOUDBASE_REGION` | 地域，如 `ap-shanghai` |

见仓库根目录 [`hepai-web/.env.production.example`](../.env.production.example)。

### 1.5 国内访问注意

- `index.html` 引用了 **Google Fonts**（Plus Jakarta Sans），国内部分网络可能慢或不可用；上线前建议改为本地字体或国内 CDN（非阻塞，属体验优化）。

---

## 二、部署方案（CloudBase 静态网站托管）

### 2.1 推荐平台

| 优先级 | 平台 | 用途 |
|--------|------|------|
| **1** | **腾讯云 CloudBase 静态网站托管** | 与云函数、云数据库 **同环境、同账号**，免跨云 CORS 配置 |
| 2 | 腾讯云 COS + CDN | 等价方案，运维略重 |
| 3 | 阿里云 OSS / 又拍等 | 需单独处理与 CloudBase 跨域与备案 |

### 2.2 构建与发布参数

| 项 | 值 |
|----|-----|
| 项目目录 | `hepai-web/` |
| 安装依赖 | `npm ci` 或 `npm install` |
| 构建命令 | `npm run build` |
| 发布目录 | **`dist`** |
| Node 版本 | 建议 18+ / 20 LTS |

### 2.3 部署方式（三选一）

**方式 1：控制台手动上传**

1. 本地 `npm run build`
2. 云开发 → 静态网站托管 → 上传 `dist` 目录（或 zip）

**方式 2：CloudBase CLI（推荐 CI）**

```bash
# 安装 @cloudbase/cli 后
cd hepai-web
npm run build
tcb hosting deploy dist -e <环境ID>
```

可在仓库增加 `cloudbaserc.json` 记录 `envId`（勿提交密钥）。

**方式 3：Git 持续部署**

- 腾讯云 CloudBase / Coding CI 关联仓库
- 构建节点执行 `npm run build`，产物目录 `dist`

### 2.4 环境变量（托管构建）

在 CloudBase **静态托管构建配置** 或 CI 中设置：

**Web Phase 1（演示站）：**

```env
VITE_MOCK_MODE=true
VITE_MOCK_FALLBACK=true
VITE_CLOUDBASE_ENABLED=false
```

**Web Phase 2（接 CloudBase）：**

```env
VITE_MOCK_MODE=false
VITE_MOCK_FALLBACK=true
VITE_CLOUDBASE_ENABLED=true
VITE_CLOUDBASE_ENV_ID=cloud1-xxxx
```

### 2.5 域名与合规

| 项 | 说明 |
|----|------|
| **默认域名** | 开通静态托管后提供 `*.tcloudbaseapp.com` 或 `*.app.tcloudbase.com` 类域名，**HTTPS 由平台提供**，可用于内测 |
| **自定义域名** | 控制台绑定 → DNS CNAME → 通常需 **ICP 备案**（大陆服务器/托管） |
| **HTTPS** | 默认域名自动 HTTPS；自定义域名需按指引完成证书（平台可申请免费证书） |
| **ICP 备案** | 正式对外推广、绑定自有域名前，应完成主体备案与网站备案；仅默认测试域名可先做功能验证 |

### 2.6 SPA 路由清单（错误文档回退后应可访问）

`/login`、`/home`、`/match`、`/inbox`、`/crm`、`/profile`、`/meetup/:id`、`/card/:id` 等（见 `src/router/index.tsx`）。

---

## 三、后端接入：Web SDK vs HTTP 访问服务

### 3.1 现状

- 云函数统一入口：`{ action, payload }` → `{ success, data, ... }`。
- `hepai-common` 鉴权使用 **`cloud.getWXContext().OPENID`**（微信小程序上下文）。
- 浏览器 **没有 `wx.cloud`**；`cloudbaseClient.ts` 仅在 `hasWxCloud()` 为真时调用。
- `mockMode=false` 且 `cloudbaseEnabled=true` 且无 wx 时：当前逻辑 **回退 mock**（`request.ts`），不破坏主流程。

### 3.2 方案 A：CloudBase Web SDK（`@cloudbase/js-sdk`）

```ts
import cloudbase from '@cloudbase/js-sdk'
const app = cloudbase.init({ env: VITE_CLOUDBASE_ENV_ID })
await app.auth().signInAnonymously() // 或自定义登录
await app.callFunction({ name: 'auth', data: { action: 'login', payload: {} } })
```

| 优点 | 缺点 |
|------|------|
| 与云开发控制台一体，官方推荐 Web 调云函数 | 需改 `cloudbaseClient.ts`、增加 SDK 体积 |
| `callFunction` 与小程序 action 模型一致 | 云函数鉴权必须支持 **Web 用户身份**（见下） |
| 可用 CloudBase Auth 管理会话 | 微信网页扫码登录需额外对接开放平台 |

### 3.3 方案 B：云函数 HTTP 访问服务

为云函数开启 HTTP 触发，或使用 **单入口 `api` 云函数** 路由 `POST /v1/auth/login` → 内部 `action: login`。

前端继续走现有 **`httpClient` + `VITE_API_BASE_URL`**。

| 优点 | 缺点 |
|------|------|
| 与现有 `options.http` 路径高度一致 | 需配置 CORS、HTTP 路径、可能新建网关函数 |
| 易用 curl/Postman 调试 | 每个函数单独开 HTTP 时 URL 分散 |
| 不依赖 wx.cloud | 仍要解决 Web 身份（JWT / CloudBase token） |

### 3.4 关键阻塞（两种方案共有）

当前 `getOpenId()` 依赖 **小程序 WXContext**，浏览器直接调用时 **OPENID 为空**。

**Web Phase 2 必须在 `hepai-common` 增加：**

- CloudBase Auth `uid` / 自定义 `userId` 映射到 `users` 表；或
- HTTP Header `Authorization: Bearer <accessToken>` 在云函数内校验；或
- Phase 2 演示期：`signInAnonymously` + 绑定 seed `u0`（仅内测）。

### 3.5 推荐结论

| 阶段 | 推荐 |
|------|------|
| **Web Phase 2** | **方案 A（CloudBase Web SDK）为主**：与静态托管、云函数同生态；扩展 `cloudbaseClient` 为 `initCloudBase()` + `callFunction` |
| **辅助** | 方案 B 可作为 **运维/调试通道**（单 `api` HTTP 云函数），非首选 |
| **Phase 1** | 不接入，**`VITE_MOCK_MODE=true`** |

**`request.ts` 目标路由（Phase 2 已实现后）：**

```
mockMode=true  → runMock
mockMode=false → cloudbaseEnabled && webSdkReady → runCloud (Web SDK)
              → else http (API_BASE_URL)
              → fail + mockFallback → runMock
```

---

## 四、上线阶段拆分

### Web Phase 1 — 静态部署 + Mock 演示（当前可做）

| 项 | 内容 |
|----|------|
| 目标 | 国内可访问的高保真演示站 |
| 前端 | `npm run build` → 静态托管上传 `dist` |
| 环境 | `VITE_MOCK_MODE=true` |
| 后端 | 不强制联调；CloudBase 云函数/库可继续在控制台准备 |
| 验收 | 默认域名 HTTPS 可开；刷新 `/home` 不 404；主流程页面可点 |

### Web Phase 2 — 接 CloudBase（Web SDK）

| 项 | 内容 |
|----|------|
| 目标 | 浏览器真实读写云数据库（经云函数） |
| 前端 | `@cloudbase/js-sdk`、`cloudbaseWebClient.ts`、扩展 `config` / `request` |
| 后端 | 改造 `hepai-common/auth.js` 支持 Web 身份；部署 auth/meetup/crm 等 |
| 环境 | `VITE_MOCK_MODE=false`、`VITE_CLOUDBASE_ENABLED=true` |
| 回退 | `VITE_MOCK_FALLBACK=true` 保留演示能力 |
| 不做 | AI、扫码、订阅消息、企业端 |

### Web Phase 3 — 正式上线

| 项 | 内容 |
|----|------|
| 用户登录 | 微信开放平台网站应用 / 手机号 / 自定义登录 |
| 权限与合规 | 隐私政策、用户协议、日志与数据说明 |
| 域名 | 自定义域名 + **ICP 备案** + HTTPS |
| 安全 | 环境变量与密钥仅 CI/控制台，不入库 |

---

## 五、文件变更清单（实施时）

### Phase 1（静态上线，改动极小）

| 文件 | 操作 |
|------|------|
| `hepai-web/.env.production.example` | 新增 — 生产环境变量模板 |
| `hepai-web/cloudbaserc.json` | 可选 — CLI 部署 `envId` |
| `hepai-web/acceptance/backend/web-deploy-china.md` | 本文档 |
| CloudBase 控制台 | 配置索引/错误文档为 `index.html` |

**不必改：** `vite.config.ts`（根路径部署已满足）。

### Phase 2（CloudBase Web）

| 文件 | 操作 |
|------|------|
| `hepai-web/package.json` | 增加 `@cloudbase/js-sdk` |
| `hepai-web/src/services/cloudbaseWebClient.ts` | 新增 — Web SDK 初始化与 callFunction |
| `hepai-web/src/services/cloudbaseClient.ts` | 改为 wx.cloud \|\| Web SDK 统一入口 |
| `hepai-web/src/services/config.ts` | 增加 `VITE_CLOUDBASE_ENV_ID` |
| `hepai-web/src/services/request.ts` | `webSdkReady` 时走 Web SDK，不仅 `hasWxCloud()` |
| `hepai-web/.env.example` | 补充 CloudBase 变量说明 |
| `miniprogram/cloudfunctions/common/auth.js` | 支持 Web Auth `uid` / token 解析 |
| `miniprogram/cloudfunctions/auth/index.js` | `login` 支持 Web 登录流 |

### 明确不修改（本轮）

- `miniprogram/miniprogram/pages/**` 原生 UI
- Taro 工程
- `ai` / `scan` / `notification` 云函数业务
- `hepai-web` 企业/主办方页面可保留入口但继续 mock

---

## 六、可继续 Mock 的功能

| 模块 | Phase 1 | Phase 2 建议 |
|------|---------|----------------|
| 主流程 UI | mock | 可接云 |
| 登录（微信） | mock 演示 | 需真实登录方案前可匿名+seed |
| AI 破冰/画像/理由 | mock / 本地模板 | 继续 mock |
| 扫码 | mock 路由 | 继续 mock |
| 订阅消息 | 无 | 不做 |
| 企业看板 / 主办方 | mock 文案 | 继续 mock |
| `server/` Node API | 不用 | 不用（CloudBase 为准） |

---

## 七、上线前检查清单

### 构建与产物

- [ ] `cd hepai-web && npm run build` 无报错
- [ ] `dist/index.html` 存在且引用 `/assets/*.js`
- [ ] `dist/assets/figma` 资源完整
- [ ] 生产环境变量已写入托管控制台（非提交 `.env.production` 含密钥）

### 静态托管

- [ ] 索引文档 = `index.html`
- [ ] 错误文档 = `index.html`（SPA）
- [ ] 默认 HTTPS 域名可访问 `/login`
- [ ] 刷新 `/home`、`/meetup/m1` 不出现 404

### 演示模式（Phase 1）

- [ ] `VITE_MOCK_MODE=true`
- [ ] 登录 → 入驻 → 首页 → 匹配 → 约见 → CRM 可走完
- [ ] 无控制台网络报错（除 Google Fonts 可选）

### Phase 2 额外项（后续）

- [ ] 云函数已部署 auth/meetup/crm/match/activity
- [ ] seed 已导入，u0 可绑定
- [ ] Web SDK 匿名/自定义登录可拿到 accessToken
- [ ] `getOpenId` Web 分支已测
- [ ] `VITE_MOCK_FALLBACK=true` 下断网可回退 mock

### 合规（Phase 3）

- [ ] 隐私政策页面可访问
- [ ] 自定义域名已备案
- [ ] HTTPS 证书有效

---

## 八、Taro 与小程序迁移

| 项 | 决策 |
|----|------|
| Taro 迁移 | **暂缓**，不排期 |
| 旧原生 UI | **冻结**，仅保留 `cloudfunctions` + `cloudbase` |
| 小程序未来 | 可选：web-view 壳加载本静态站 / 或远期再评估 Taro |

---

## 九、建议下一步（请你确认后执行）

1. **Web Phase 1 实施**：配置 CloudBase 静态托管 SPA 回退，创建 `.env.production` 用于 CI，`tcb hosting deploy` 或控制台首屏上传。
2. **文档同步**：在 `wenjian/启动和关闭项目.md` 增加「网页版部署」章节（可选）。
3. **Web Phase 2 设计评审**：确认 Web 登录方式（匿名演示 vs 微信扫码）后再改 `auth.js` 与 `cloudbaseWebClient.ts`。

---

## 十、问题速查

| 问题 | 答案 |
|------|------|
| 现阶段是否建议 hepai-web 网页版上线？ | **是**，Phase 1 成本低、与「hepai-web 为准」一致 |
| 推荐部署平台？ | **CloudBase 静态网站托管** |
| 暂缓 Taro/小程序 UI？ | **是** |
| 云函数能否保留？ | **全部保留**，仅扩展 Web 鉴权 |
