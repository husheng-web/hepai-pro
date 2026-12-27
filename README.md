# 和拍 Pro / Hepai Pro

面向会展与行业峰会场景的 **AI 商务社交与人脉关系沉淀产品**——打通「供需匹配 → AI 破冰 → 线下找人相认 → 商业备忘 → CRM 跟进」完整闭环，解决展会社交“找谁聊、怎么面、加完微信即失联”三大断层。

---

## 核心界面预览

<table>
  <tr>
    <td align="center"><b>1. AI 供需匹配</b></td>
    <td align="center"><b>2. AI 破冰助手</b></td>
    <td align="center"><b>3. 线下找人模式</b></td>
    <td align="center"><b>4. 人脉 CRM 沉淀</b></td>
  </tr>
  <tr>
    <td align="center"><img src="hepai-web/acceptance/browser/all-pages/05-match.png" width="190" alt="AI 供需匹配" /></td>
    <td align="center"><img src="hepai-web/acceptance/browser/all-pages/19-icebreaker-u1.png" width="190" alt="AI 破冰助手" /></td>
    <td align="center"><img src="hepai-web/acceptance/browser/all-pages/10-meetup-1-find.png" width="190" alt="线下找人模式" /></td>
    <td align="center"><img src="hepai-web/acceptance/browser/all-pages/12-crm-all.png" width="190" alt="人脉 CRM 沉淀" /></td>
  </tr>
</table>

---

## 产品解决的三个断层

1. **信息断层（找谁聊）**：围绕参会者的供给（Supply）与需求（Demand）生成画像与 AI 推荐理由，将现场盲盒式搭讪转为高意向定向匹配。
2. **场景断层（怎么面）**：提供 AI 破冰话题、约见配额确认、以及面向拥挤展馆的「找人模式」（碰面倒计时 + 当日穿着特征 + 官方会合点指引）。
3. **转化断层（如何跟）**：线下碰面后直接记录商业备忘，自动沉淀进轻量化人脉 CRM（待见面 / 推进中 / 已成交 / 待跟进任务），避免人脉止步于微信好友列表。

核心链路：`AI 匹配` → `名片与破冰` → `约见确认` → `找人模式碰面` → `商业备忘` → `CRM 跟进`

---

## 仓库结构

| 目录 | 说明 | 核心技术栈 |
|------|------|------------|
| [`hepai-web/`](hepai-web/) | Web / H5 完整演示与本地全栈版（21+ 页面，支持开箱即用 Mock 与真实 HTTP 双模式，含自动化验收与 31 张全链路截图） | React 19 + TypeScript + Vite 8 + Express 4 + Prisma 6 + SQLite |
| [`hepai-taro/`](hepai-taro/) | 微信小程序跨端实现（已跑通微信云开发 `auth` / `activity` / `match` / `meetup` / `crm` 最小真实读写闭环） | Taro 3.6 + React 18 + TypeScript + Sass |
| [`miniprogram/`](miniprogram/) | 微信云开发云函数源码（`cloudfunctions/`）与数据库种子脚本（`cloudbase/`） | WeChat CloudBase |
| [`wenjian/`](wenjian/) | 从服务设计调研、核心 PRD、Figma 页面映射、UI 提示词到技术架构的完整产品文档 | Markdown / PRD / 架构图 |

---

## 快速体验（Web 演示版）

默认开启 Mock 模式与本地种子数据，无需配置数据库即可在浏览器体验完整流程：

```bash
cd hepai-web
pnpm install   # 或 npm install
pnpm dev       # 或 npm run dev
```

启动后访问 `http://127.0.0.1:5173`。如需启用真实本地 Express + SQLite 后端或运行自动化验收，详见 [`hepai-web/README.md`](hepai-web/README.md)。

### 小程序端构建（Taro）

```bash
cd hepai-taro
pnpm install        # 或 npm install
pnpm build:weapp    # 或 npm run build:weapp，输出后使用微信开发者工具导入
```

---

## 相关文档

- 核心需求文档：[`wenjian/商业社交小程序_核心PRD.md`](wenjian/商业社交小程序_核心PRD.md)
- 技术架构说明：[`wenjian/技术架构.md`](wenjian/技术架构.md)
- Web 端启动与验收指南：[`hepai-web/README.md`](hepai-web/README.md)
- 小程序云开发 MVP 验收报告：[`hepai-taro/acceptance/phase-5b-cloudbase-mvp-report.md`](hepai-taro/acceptance/phase-5b-cloudbase-mvp-report.md)
