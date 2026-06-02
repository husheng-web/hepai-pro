# 阶段 2.6 完成报告

生成时间: 2026-05-26

## 交付物

| # | 交付物 | 路径 | 状态 |
|---|--------|------|------|
| 1 | 页面完整性审计表 | `acceptance/phase-2.6/page-audit.md` | ✅ |
| 2 | 图标资源审计表 | `acceptance/phase-2.6/icon-audit.md` | ✅ |
| 3 | P1/P2 修复 | 见下方「已修复项」 | ✅ |
| 4 | 缺失资源 | 0 缺失 / 0 扩展名错误 | ✅ |
| 5 | 验收截图 | `acceptance/browser/all-pages/*.png` (31 张) | ✅ 31/31 |
| 6 | Build | `npm run build` | ✅ 通过 |
| 7 | 阶段 3 准入 | 见下方判断 | ✅ 可进入 |

## ui界面 像素对照修复 (2026-05-26)

对照 `wenjian/ui界面/` 45 张参考图，修复：

1. **TabBar 图标过小** — 裁剪 `tab-*.svg` viewBox + 各 tab 独立尺寸
2. **CRM 已成交** — 按参考图重写为林总/王总卡片（成交结果、合作记录、查看详情/再次合作）
3. **CRM 暂无需求** — 按参考图改为 5 位联系人卡片列表（非空状态页）

映射表: `acceptance/phase-2.6/ui-reference-map.md`

## 已修复项

### 资源补齐
- 运行 `assets:download` — 228/228 资源落盘（avatars、crm、enterprise、scan JPG 等）
- `assets:fix-extensions`、`download-icon-fixes`、`normalize-figma-svgs`
- 新增 `scripts/sync-tab-active-icons.mjs` — Tab active/inactive 同几何仅换色
- 新增 `scripts/crop-profile-stats.mjs` — Profile stat SVG viewBox 裁剪

### 图标统一 (FigmaIcon)
- Home hero/CTA/任务/星标
- Match 筛选/星标/日历/忽略
- MeetupDetail 全部 11 个 detail 图标
- Inbox 匹配/引用/时钟/地点
- CRM header + 筛选图标
- Scan 5 态 header + state 图标
- P1 页：Icebreaker、QuotaLimit、MeetupFail、Followups、ActivitySwitch、ProfileEdit
- B 端：Enterprise 指标图标；Organizer 改用 `headerShield`

### 功能 / Mock 修复
- Scan meetup：`/meetup/m1/find` → `/meetup/1/find`
- CRM closed：`FIGMA_CRM_CLOSED` + `CrmTaskCard` closed 变体
- CRM none：`EmptyState` + `assets.emptyStates.noSearch`
- Icebreaker：`:id` 路由参数驱动匹配度显示

## 验收结果

```
npm run build          → ✓ tsc + vite build 通过
npm run audit:phase-2.6 → Missing assets: 0, wrong ext: 0
npm run screenshots:all → 31/31 PNG + manifest.json
```

截图目录: `hepai-web/acceptance/browser/all-pages/`

## 阶段 3 准入判断

| 条件 | 结果 |
|------|------|
| 31 路由可开、无 404/白屏 | ✅ manifest 31/31 ok |
| 图标/头像可见 | ✅ 资源 0 缺失 |
| Build 通过 | ✅ |
| 未进入状态流转 | ✅ 仅静态 Mock |

**结论：满足阶段 3 准入条件。**

## 后续可选优化（非本阶段范围）

- Login/Onboarding/CardDetail 等页 raw `<img>` 可继续迁移 FigmaIcon
- Organizer 其余图标 FigmaIcon 化
- Match 空列表接入 `EmptyState.noRecommendations`
