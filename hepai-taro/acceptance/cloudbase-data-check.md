# CloudBase 云端数据检查清单

本地 `npm run check:seed` 只校验 **seed 源文件** 一致性，无法读取线上数据库。导入 seed 或迁移用户后，请在 **微信云开发控制台** 按本清单逐项确认。

---

## 0. Demo 主账号白名单（P0.14）

云函数 [`demoSeed.js`](../../miniprogram/cloudfunctions/common/demoSeed.js) 配置：

| 配置 | 默认值 | 说明 |
|------|--------|------|
| `DEMO_SEED_USER_ENABLED` | `true` | 设为 `false` 关闭 u0 演示绑定 |
| `DEMO_PRIMARY_OPENID` | `oU5pJ3SNmeAOHHTRAyXbokUivV1U` | **仅此 openid** 可绑定 / 迁移 / 创建 u0 |

规则：

- **白名单 openid**：登录后 `currentUser.id === 'u0'`；若曾存在随机用户（如 `e8d4c915...`），auth 会自动迁移到 u0 并删除孤儿用户
- **其他 openid**：创建 `user_<hash>`，**不会**占用 u0；推荐来自 `activity_members + user_profiles` fallback
- **不会误删** u1–u7 推荐用户

可在云函数环境变量中覆盖 `DEMO_PRIMARY_OPENID`（勿写入前端）。

---

## 1. users 集合

| 检查项 | 期望 | 如何查 |
|--------|------|--------|
| 你的 demo 账号 | `_id: u0`，openid = `DEMO_PRIMARY_OPENID` | 按 openid 搜索 |
| 其他真实用户 | `_id: user_*`，各自 openid | 按 openid 搜索 |
| 无随机孤儿用户 | 不存在 `e8d4c9156a212c280003495a375fb7a9` 等旧 login 自动 id | 重新登录后 auth 应自动删除 |
| 推荐对象 | u1–u7 均存在 | `_id` in u1…u7 |
| openid 唯一 | 同一 openid 仅一条 users 文档 | 按 openid 搜索 |

**手动兜底**（自动迁移失败时）：导入 [`seed-import/users.u0.current.json`](../../miniprogram/cloudbase/seed-import/users.u0.current.json)。

---

## 2. user_profiles 集合

| 检查项 | 期望 |
|--------|------|
| demo 主账号名片 | `userId: u0`, `activityId: act1` |
| 真实新用户名片 | `userId: user_*`, `activityId: act1`（login 自动创建最小 profile） |
| 推荐人脉 | `userId: u1`…`u7`, `activityId: act1` |

---

## 3. activity_members 集合

| 检查项 | 期望 |
|--------|------|
| demo 主账号 | `userId: u0`, `activityId: act1` |
| 真实新用户 | `userId: user_*`, `activityId: act1` |
| 推荐用户 | u1–u7 均在 act1 下 |

---

## 4. matches 集合

| 检查项 | 期望 |
|--------|------|
| demo 主账号 (u0) | `viewerId: u0`，`userId: u1–u7` |
| 真实新用户 (user_*) | 通常无固定 matches 记录 |

- **u0**：优先读 `matches.viewerId = u0`
- **user_***：无 matches 时，`match.getRecommendations` 从 `activity_members ∩ user_profiles` 生成推荐（排除自己）

---

## 5. 关联集合（可选）

- `activities`：存在 `_id: act1`
- `meeting_points`：`activityId: act1`，_id 为 p1/p2/p3
- `meetups` / `contacts`：参与用户的 userId 均在 user_profiles 中

---

## 6. 登录后快速验证

1. 清除小程序缓存，重新编译 `build:weapp:cloud`
2. 部署 **auth**、**match** 云函数（云端安装依赖）
3. 用你的微信登录 → 云函数日志应含：
   - `[auth] demoPrimaryMatched true`
   - `[auth] login userId u0`
   - （若曾有随机用户）`[auth] migrate random user to u0 e8d4c915...`
4. 首页 / 个人页：`currentUser.id === 'u0'`
5. AI 匹配页：`[match] returned count` > 0，显示 u1–u7
6. 其他微信号登录：`demoPrimaryMatched false`，`login userId user_*`，匹配页仍有 fallback 推荐

---

## 7. 常见问题

| 现象 | 可能原因 | 处理 |
|------|----------|------|
| 推荐为空 (u0) | 登录用户 id 不是 u0 | 重新登录；确认 `DEMO_PRIMARY_OPENID` 与你的 openid 一致 |
| 推荐为空 | user_profiles / users.demo 未导入 | 导入 seed-import |
| 仍命中随机用户 | auth 未部署 | 部署 auth 后重新登录 |
| 他人变成 u0 | 白名单配置错误 | 确认仅 `DEMO_PRIMARY_OPENID` 可绑 u0 |
| duplicate key | 集合已有同 _id | 见 [cloudbase-seed-reimport-guide.md](./cloudbase-seed-reimport-guide.md) |

---

## 8. 本地命令

```bash
cd hepai-taro
npm run check:seed      # seed 源文件 + users.demo + users.u0.current
npm run seed:jsonl      # 重新生成 seed-import（不含 users.u0.current 自动转换，需单独维护）
```

`users.u0.current.json` **不**纳入 `seed:jsonl` 全量转换，避免误覆盖线上 u0；修改后手动更新 `seed/` 与 `seed-import/` 两份文件。
