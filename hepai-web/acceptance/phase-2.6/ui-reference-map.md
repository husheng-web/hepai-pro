# ui界面 参考对照映射

参考目录: `wenjian/ui界面/` (45 张 PNG)

| 参考文件 | 路由 | 状态 |
|---------|------|------|
| 首页 Dashboard (V2).png | /home | ✅ Tab 图标已裁剪对齐 |
| 人脉 CRM - 全部联系人模式 (最终优化版).png | /crm?tab=all | ✅ |
| 人脉 CRM - 任务卡片 - 待见面.png | /crm?tab=pending | ✅ |
| 人脉 CRM - 任务卡片 - 推进中.png | /crm?tab=progress | ✅ |
| 人脉 CRM - 任务卡片 - 已成交.png | /crm?tab=closed | ✅ 已按参考重写卡片 |
| 人脉 CRM - 任务卡片 - 暂无需求.png | /crm?tab=none | ✅ 已按参考改为联系人列表 |
| AI 匹配雷达页 (V2).png | /match | ✅ |
| 跟进提醒页 (V2).png | /followups | ✅ |
| 约见卡不足页面.png | /quota-limit | ✅ |
| 扫码结果页*.png | /scan?type=* | ✅ |
| 企业数据看板 - 真人头像增强版.png | /enterprise | ✅ |
| 主办方后台配置预览页.png | /organizer | ✅ |

## TabBar 修复

**问题:** `tab-match/meetup/crm/profile.svg` 含 Figma Margin 宽 viewBox (58–62px)，24px 渲染后图标极小。

**修复:**
- `scripts/crop-tab-icons.mjs` — 裁剪至实际 path 边界
- `BottomTabBar` — 各 tab 独立 width/height
- `npm run assets:crop-tabs` — 资源重下后重跑

## CRM 修复

- **已成交:** 林总/王总卡片 + 成交结果/合作记录/双按钮
- **暂无需求:** 联系人卡片列表 + 双操作按钮 + 底部说明文案
