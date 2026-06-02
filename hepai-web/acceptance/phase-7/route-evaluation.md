# Phase 7A 技术路线评估报告

**日期：** 2026-05-27  
**阶段：** Phase 7A — 真实微信登录 / 小程序迁移路线评估  
**结论：** **推荐路线 A（继续 Web/H5）+ miniprogram 归档 + 未来 Taro POC；本阶段不迁移小程序、不实现真实微信登录**

---

## 1. 当前项目结构检查

| # | 检查项 | 结论 |
|---|--------|------|
| 1 | `hepai-web/` | **存在** — Web/H5 主项目（git 根），Phase 6.4 已封版 |
| 2 | `miniprogram/` | **存在** — 与 hepai-web 同级，微信原生小程序（WXML/WXSS/JS） |
| 3 | hepai-web 技术栈 | React 19 + Vite 8 + TypeScript + React Router 7 + Context/useReducer + LocalStorage |
| 4 | `src/services/` | **存在** — 8 域 service 层 |
| 5 | `aiService.ts` | **存在** — mock + 可选 stub HTTP |
| 6 | `request.ts` | **存在** — mockMode 分支 + httpClient |
| 7 | `backend/` | **不存在**（Phase 8A 新建）；现有 `server/` 为业务 stub（:3000） |
| 8 | `.env.example` | **存在** — VITE_MOCK_MODE、VITE_API_BASE_URL |
| 9 | npm scripts | dev / dev:all / server:* / audit:* / acceptance:phase-6-* / build |
| 10 | 主流程可运行 | **是** — mockMode=true 默认完整演示；Phase 6 HTTP+SQLite 可用 |

---

## 2. 三条路线对比

### 路线 A：继续 Web/H5

| 维度 | 评估 |
|------|------|
| 适配成本 | **最低** — 增量接入 AI backend、未来 H5 OAuth |
| Figma 高保真 | **已达成**，继续增量 |
| 真实微信登录 | H5 网页授权可行，非小程序原生体验 |
| 扫码/订阅/上传 | H5 受限，需小程序或 App 补齐 |
| 真实 AI | **最适合** — 独立 backend，Key 在后端 |
| 作品集 | **最强** — 浏览器即开、自动化验收 |
| 上线价值 | B2B 活动 H5、WebView 内嵌快速验证 |
| 保留 | hepai-web 全部 + server stub + miniprogram 归档 |
| 重写 | AI backend + 少量页面增量 |

### 路线 B：迁回微信小程序原生

| 维度 | 评估 |
|------|------|
| 适配成本 | **最高** — 21+ React 页 → WXML，store/service 全重写 |
| Figma 高保真 | 需重做（当前 miniprogram UI 与 hepai-web 不一致） |
| 真实微信登录 | **原生最佳** |
| 扫码/订阅/上传 | **完整** |
| 真实 AI | 需云函数或 API，与 Web 重复建设 |
| 作品集 | 需开发者工具 + 真机 |
| 上线价值 | 微信生态正式上架必选 |
| 保留 | miniprogram 为主 |
| 重写 | hepai-web 几乎全部 |

### 路线 C：Taro / React 小程序化

| 维度 | 评估 |
|------|------|
| 适配成本 | **中高** — React 可复用，需 Taro 组件/样式适配 |
| Figma 高保真 | 部分复用 hepai-web 组件 |
| 真实微信登录 | Taro.login 封装良好 |
| 扫码/订阅/上传 | 通过 Taro API 完整 |
| 真实 AI | 同路线 A，共享 backend |
| 作品集 | 中等 |
| 上线价值 | 长期最优（一套 React 代码多端） |
| 保留 | hepai-web 逻辑 → Taro 项目 |
| 重写 | 页面适配层 + 构建配置 |

---

## 3. 重点问题回答

| 问题 | 回答 |
|------|------|
| 现在是否应该马上迁回小程序？ | **否。** Web 主流程、Figma、Service、stub 持久化已就绪；迁移会中断 AI 验证。 |
| 是否可以先在 Web/H5 接真实 AI？ | **是，且推荐。** AI 与微信登录解耦，Phase 8A 优先。 |
| 未来上线微信小程序是否建议 Taro？ | **建议评估 Taro**，而非直接迁回现有 miniprogram。hepai-web 已是 React，复用成本低于重写 WXML。 |
| 原 miniprogram 是否继续维护？ | **保留、冻结功能开发。** 作微信能力对照与历史参考，不删除。 |
| hepai-web 可否作后续迁移参考？ | **是。** 页面、状态机、API 契约可直接映射 Taro 或原生。 |
| 当前最推荐的下一步？ | **Phase 8A：Web/H5 + 独立 AI backend 破冰话题最小闭环。** |

---

## 4. 推荐路线

**路线 A（继续 Web/H5）+ miniprogram 归档 + 未来 Taro POC**

理由：

1. 当前资产集中在 hepai-web，迁移 ROI 低
2. AI 接入与平台选择解耦，可先验证产品价值
3. miniprogram 保留作对照，不阻塞 Web 迭代
4. 真实微信登录留 Phase 7B；小程序化留 Phase 7C

---

## 5. 后续阶段建议（范围外）

| 阶段 | 内容 |
|------|------|
| Phase 7B | H5 微信 OAuth 评估（非本阶段） |
| Phase 7C | Taro 小程序 POC（1–2 页迁移验证） |
| Phase 8B+ | 画像解析、匹配理由等 AI 能力扩展 |
