# 和拍 Pro — Web Phase 1 上线验收与作品集说明

**文档版本：** Web Phase 1 Release  
**发布日期：** 2026-05  
**状态：** 已上线 · Mock 演示版

---

## 1. 项目名称

**和拍 Pro（Hepai Pro）**

---

## 2. 产品定位

面向**大型会议、展会、峰会、闭门会**等线下活动场景的 **AI 商务社交** 产品。

参会者在单次活动内可完成：

- AI 辅助建立商务画像
- 活动内人脉匹配与推荐
- 限量约见卡发起与确认
- 现场「找人模式」与相认码碰面
- 会后商业备忘与 CRM 跟进

本线上版本为 **Web Mock 演示版**，用于作品集展示、产品路演与客户 demo，**不依赖真实后端**即可体验完整主流程。

---

## 3. 线上演示地址

**正式演示入口（Hash 路由）：**

[https://hepai-web-prod-d0gnvzzbi03da0190-1439543524.tcloudbaseapp.com/#/login](https://hepai-web-prod-d0gnvzzbi03da0190-1439543524.tcloudbaseapp.com/#/login)

> 使用 `#/` 前缀访问子页面，例如 `#/home`、`#/match`。直接刷新子路径依赖静态托管 SPA 配置；当前生产环境采用 **HashRouter**，推荐始终通过 `#/路径` 访问。

---

## 4. 当前版本状态

| 项 | 说明 |
|----|------|
| 版本代号 | **Web Phase 1** |
| 模式 | **Web Mock 演示版** |
| 数据 | 本地 seed + LocalStorage（`hepai-app-state-v1`） |
| 后端 | **未接** CloudBase 云函数 / 云数据库 |
| 登录 | Mock 演示登录，提示「演示模式已开启，可体验完整流程」 |
| 小程序 | 旧原生 miniprogram UI **已冻结**，非本版本交付物 |

---

## 5. 技术栈

| 层 | 技术 |
|----|------|
| 前端框架 | React 19 + TypeScript |
| 构建工具 | Vite 8 |
| 路由 | React Router 7（**HashRouter**，适配静态托管） |
| 样式 | CSS Modules + Figma 设计 token |
| 状态管理 | React Context + useReducer |
| 演示持久化 | LocalStorage |
| Service 层 | `mockAdapter` + `request.ts`（mock / HTTP / CloudBase 预留） |
| 部署 | 静态资源 `dist/` |

**仓库内保留、本版本未启用：** Express stub（`:3000`）、AI 后端（`:8787`）、CloudBase 云函数（`miniprogram/cloudfunctions/`）。

---

## 6. 部署平台

**腾讯云 CloudBase — 静态网站托管**

- 环境：与后续 CloudBase 后端同账号（Phase 2 复用）
- 访问：平台默认 HTTPS 域名
- 路由：Hash 模式，无需错误文档回退亦可正常刷新子页

详细部署设计见 [`acceptance/backend/web-deploy-china.md`](./backend/web-deploy-china.md)。

---

## 7. 本地启动方式

```powershell
cd "d:\code\hepai SaaS\hepai-web"
npm install
npm run dev
```

浏览器打开：**http://127.0.0.1:5173/#/login**

日常演示（含 AI fallback 文案，仍可不启真实 AI）：

```powershell
npm run dev:ai-all
```

操作说明详见仓库 [`wenjian/启动和关闭项目.md`](../../wenjian/启动和关闭项目.md)。

---

## 8. Build 方式

```powershell
cd "d:\code\hepai SaaS\hepai-web"
npm run build
```

| 项 | 值 |
|----|-----|
| 命令 | `npm run build`（`tsc -b && vite build`） |
| 输出目录 | `hepai-web/dist/` |
| 推荐生产变量 | 见 `.env.production.example` |

**Web Phase 1 推荐构建变量：**

```env
VITE_MOCK_MODE=true
VITE_MOCK_FALLBACK=true
VITE_CLOUDBASE_ENABLED=false
```

本地预览构建结果：

```powershell
npm run preview
# http://localhost:4173/#/login
```

---

## 9. 重新上传 CloudBase 的步骤

1. 本地执行 `npm run build`，确认 `dist/` 生成且无报错。
2. 登录 [腾讯云 CloudBase 控制台](https://console.cloud.tencent.com/tcb) → 选择环境 → **静态网站托管** → **文件管理**。
3. （建议）清空根目录旧文件，避免 JS/CSS hash 混用。
4. 上传 **`dist` 目录内全部文件**到根路径 `/`（含 `index.html`、`assets/`、`favicon.svg` 等）。
5. 打开默认域名验证 `#/login` 可访问。

**CLI 方式（可选）：**

```powershell
cd "d:\code\hepai SaaS\hepai-web"
npm run build
tcb hosting deploy dist -e <你的环境ID>
```

配置文件：[`hepai-web/cloudbaserc.json`](../cloudbaserc.json)。

---

## 10. 线上测试路径

**前置：** 建议首次访问前在浏览器控制台执行：

```javascript
localStorage.removeItem('hepai-app-state-v1')
location.reload()
```

**基础可达性：**

| 页面 | URL |
|------|-----|
| 登录 | `…tcloudbaseapp.com/#/login` |
| 入驻 | `…/#/onboarding` |
| 画像确认 | `…/#/onboarding/confirm` |
| 首页 | `…/#/home` |
| 匹配 | `…/#/match` |
| 名片详情 | `…/#/card/u1` |
| 约见收件箱 | `…/#/inbox` |
| 约见详情 | `…/#/meetup/m1` |
| 找人模式 | `…/#/meetup/m1/find` |
| 商业备忘 | `…/#/meetup/m1/memo` |
| CRM | `…/#/crm` |
| 联系人详情 | `…/#/contact/c3` |
| 我的 | `…/#/profile` |

**验收要点：**

- [ ] 登录后提示友好（非「API 不可用」类报错文案）
- [ ] 入驻页：行业 / 职级 / 供需标签可选，「生成商务画像」可进入确认页
- [ ] 确认画像后进入首页 TabBar 正常
- [ ] 各 Tab 切换无白屏
- [ ] 刷新任意 `#/路径` 页面可恢复（Hash 路由）

---

## 11. 主流程演示路径（约 3 分钟 · 作品集推荐）

| 顺序 | 步骤 | 路由 | 讲解要点 |
|------|------|------|----------|
| 1 | 登录 | `#/login` | 演示模式，无需微信/后端 |
| 2 | 入驻 | `#/onboarding` | 选行业、职级、供需标签 |
| 3 | 画像确认 | `#/onboarding/confirm` | 确认 AI/表单画像 |
| 4 | 首页 | `#/home` | 约见配额、待办概览 |
| 5 | 匹配 | `#/match` → `#/card/u1` | 推荐列表、匹配理由 |
| 6 | 发约见 | `#/meetup/send/u1` | 选时间与会合点 |
| 7 | 收件箱 | `#/inbox` | 同意见面，状态流转 |
| 8 | 约见详情 | `#/meetup/m1` | 查看相认码与会合信息 |
| 9 | 找人模式 | `#/meetup/m1/find` | 线下相认、确认碰面 |
| 10 | 商业备忘 | `#/meetup/m1/memo` | 意向、行动项、跟进日 |
| 11 | CRM | `#/crm` → `#/contact/c3` | 人脉状态、推进/成交 |
| 12 | 收尾 | `#/home` 或 `#/profile` | 统计与重置演示数据 |

**重置演示：** `#/profile` →「重置演示数据」，或清除 LocalStorage 后从 `#/login` 重来。

更完整脚本见 [`acceptance/demo-script.md`](./demo-script.md)。

---

## 12. 当前未接真实后端说明

| 能力 | Web Phase 1 状态 |
|------|------------------|
| CloudBase 云函数 | 未接入（代码已预留于 `miniprogram/cloudfunctions/`） |
| CloudBase 云数据库 | 未接入 |
| CloudBase Web SDK | 未接入 |
| 微信真实登录 | Mock |
| AI 破冰 / 画像 / 匹配理由 | 本地模板或 optional AI 后端，线上默认 fallback |
| 扫码 | Mock 路由演示 |
| 订阅消息 | 未做 |
| 企业看板 / 主办方 | 演示入口，mock 文案 |
| Express `:3000` stub | 未部署，仅本地开发可选 |

**设计意图：** 降低演示与部署成本，保证**单页静态托管**即可完整展示产品闭环；后端契约与 CloudBase 设计文档已就绪，便于 Phase 2 切换。

相关文档：

- [`acceptance/backend/cloudbase-design.md`](./backend/cloudbase-design.md)
- [`acceptance/backend/web-deploy-china.md`](./backend/web-deploy-china.md)
- [`acceptance/backend/api-contract-next.md`](./backend/api-contract-next.md)

---

## 13. 后续 Phase 2 计划（概要）

| 阶段 | 目标 |
|------|------|
| **Web Phase 2** | hepai-web 接 **CloudBase Web SDK**（或 HTTP 网关）；`mockMode=false` 时真实读写云函数 + 云数据库 |
| **鉴权** | 扩展 `hepai-common` 支持 Web 身份（非仅小程序 OPENID） |
| **Web Phase 3** | 正式域名、ICP 备案、隐私政策、生产级登录 |
| **暂缓** | Taro 小程序迁移、旧 miniprogram 原生 UI 迭代 |

---

## 附录 A — 作品集项目介绍（可直接引用）

### 短版（约 80 字）

**和拍 Pro** 是一款面向会议场景的 AI 商务社交 Web 应用。我在产品中实现了从 **AI 匹配 → 线下约见 → 找人碰面 → 商业备忘 → CRM 跟进** 的完整闭环，并采用 React + TypeScript 高保真还原 Figma 设计，部署于腾讯云 CloudBase 静态托管，支持零后端 Mock 演示。

### 标准版（约 200 字）

**和拍 Pro** 解决大型活动中「建联易、跟进难」的问题：参会者常在会场交换名片后缺乏结构化跟进，有效合作难以沉淀。

本产品覆盖商务社交全链路：**AI 匹配推荐**帮助快速发现高价值人脉；**约见卡与收件箱**控制社交节奏；**找人模式与相认码**解决现场找不到人的痛点；**商业备忘**把碰面转化为可执行事项；**CRM** 统一管理推进中与已成交人脉。

本仓库为 **Web 高保真演示版**：React 19 + TypeScript + Vite，Service 层统一封装 mock/HTTP/CloudBase 三种通道，已上线 CloudBase 静态托管。当前版本以 Mock 数据完整演示主流程，后端 CloudBase 云函数与数据库设计已完成，可平滑进入 Phase 2 真实后端联调。

**线上演示：** [https://hepai-web-prod-d0gnvzzbi03da0190-1439543524.tcloudbaseapp.com/#/login](https://hepai-web-prod-d0gnvzzbi03da0190-1439543524.tcloudbaseapp.com/#/login)

### 讲解用一句话

> 和拍 Pro 把一次会议里的弱关系，做成一条可跟进的商业流水线——从匹配到 CRM，全在一个产品里跑通。

---

## 附录 B — Phase 1 上线验收清单

- [x] `npm run build` 通过
- [x] CloudBase 静态托管部署成功
- [x] HashRouter 线上可访问
- [x] 登录 → 入驻 → 首页主链路可演示
- [x] 匹配 → 约见 → 找人 → 备忘 → CRM 闭环可点击
- [x] 演示模式文案友好，不暴露「API 不可用」类报错
- [ ] 自定义域名 + ICP（Phase 3）
- [ ] CloudBase 真实后端（Phase 2）

---

## 相关文档索引

| 文档 | 用途 |
|------|------|
| [`demo-script.md`](./demo-script.md) | 分秒级路演脚本 |
| [`final-delivery-report.md`](./final-delivery-report.md) | 封版工程报告 |
| [`web-deploy-china.md`](./backend/web-deploy-china.md) | 国内部署方案 |
| [`cloudbase-design.md`](./backend/cloudbase-design.md) | 后端设计（Phase 2） |
