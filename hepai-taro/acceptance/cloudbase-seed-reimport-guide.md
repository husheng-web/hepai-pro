# CloudBase Seed 安全重导指南

本文说明在 CloudBase 控制台重新导入演示 seed 时，如何避免 `duplicate key` 冲突，并保护当前登录用户（`u0`）的 `openid` 绑定。

---

## 为什么会出现 duplicate key

CloudBase 数据库以 `_id` 为主键。控制台「导入」是**插入**新文档，不会自动覆盖已有记录。

若集合里已有旧 seed（例如 `activities` 中已有 `_id: "act1"`），再次导入同名 `_id` 会报错：

```text
E11000 duplicate key error collection: activities
key: { _id: "act1" }
```

这说明：**不是 seed 文件坏了，而是目标集合里已有同主键数据**。需要先清空可清空的集合，或只导入缺失的记录。

---

## 哪些集合可以清空后重导

以下集合为**演示数据**，清空后重导通常安全（会丢失该集合内所有记录，包括你测试时写入的约见/联系人等）：

| 集合 | 说明 | 重导前建议 |
|------|------|------------|
| `activities` | 活动定义 | 可清空后重导 |
| `activity_members` | 活动成员关系 | 可清空后重导 |
| `user_profiles` | 活动内名片资料 | 可清空后重导 |
| `matches` | 推荐匹配 | 可清空后重导 |
| `meeting_points` | 会合点 | 可清空后重导 |
| `meetups` | 约见记录 | 可清空后重导 |
| `contacts` | 联系人 | 可清空后重导 |
| `follow_ups` | 跟进 | 可清空后重导 |
| `memos` | 备忘（若有） | 可清空后重导 |

**操作方式（微信云开发控制台）**：数据库 → 选中集合 → 高级操作 / 清空集合（或逐条删除测试数据）。

---

## users 集合为什么不能随便清空

`users` 存的是**账号级**数据，与微信 `openid` 绑定：

- **`u0`**：首次登录时，auth 云函数会把你的真实 `openid` 写入 `users.u0`（seed 里 `u0.openid` 为空占位）。
- 若**清空整个 `users` 集合**或**用 `users.json` 全量覆盖导入**，会：
  - 丢失已绑定的 `openid` → 需重新走登录/onboarding；
  - 或把 `u0` 的 `openid` 盖回空字符串 → 当前会话失效。

因此重导时：

- **不要**导入 `seed-import/users.json`（含 u0-u7）。
- **应**导入 `seed-import/users.demo.json`（**仅 u1-u7**），补全推荐对象账号，不触碰 u0。

若 u1-u7 已存在且仅需更新字段，可在控制台逐条编辑，或先**仅删除 u1-u7** 再导入 `users.demo.json`（不要删 u0）。

---

## 推荐导入顺序

文件位于：`miniprogram/cloudbase/seed-import/`（内容为 **JSON Lines**，扩展名 `.json`）。

### 场景 A：首次补全演示数据（集合为空或缺表）

按依赖顺序导入：

1. `activities.json`
2. `activity_members.json`
3. **`users.demo.json`**（仅 u1-u7，不导 users.json）
4. `user_profiles.json`
5. `matches.json`
6. `meeting_points.json`
7. `meetups.json`（可选）
8. `contacts.json`（可选）
9. `follow_ups.json`（可选）

### 场景 B：已有旧 seed，需全量重置演示数据

1. 在控制台**清空**上表所列可清空集合（**勿清空 `users`，或清空后勿导入含 u0 的 users.json**）。
2. 确认 `users` 中 **u0 仍在且 `openid` 为你的微信 openid**（云开发 → 数据库 → users → 查 u0）。
3. 若 u1-u7 已存在导致 duplicate key：只删除 `u1`–`u7` 文档，或跳过已存在的 users 导入。
4. 按「场景 A」顺序重新导入。

### 生成 / 校验本地 seed 文件

在 `hepai-taro` 目录：

```bash
npm run check:seed    # 校验 seed 与 users.demo 一致性
npm run seed:jsonl    # 重新生成 seed-import/*.json（含 users.demo.json）
```

---

## 如何确认 user_profiles / matches / users 一致

### 本地（导入前）

```bash
cd hepai-taro
npm run check:seed
```

应看到：

- `user_profiles` 含 u0-u7 共 8 条（u0 为当前用户名片，u1-u7 为推荐对象）
- `matches` 的 `userId`（u1-u7）均在 `user_profiles` 中
- `users.demo` 仅 u1-u7，且与 `matches` 推荐目标一致
- `seed-import/users.demo.json` 已生成

### 云端（导入后）

在云开发控制台抽查：

| 检查项 | 期望 |
|--------|------|
| `users` | 存在 **u0**（openid 非空）及 **u1-u7** |
| `user_profiles` | `activityId: act1` 下存在 u0、u1…u7 的 `userId` |
| `matches` | `viewerId: u0`，`userId` 为 u1-u7 之一 |
| `activity_members` | act1 下含 u0-u7 |
| `meeting_points` | `activityId: act1`，`_id` 为 p1/p2/p3 |

当前登录用户 id 应为 **u0**（auth 绑定 seed u0 后）。`matches.viewerId` 与 `users._id` 一致才能拉到推荐列表。

---

## 导入后如何测试发送约见卡

1. **重新编译并打开严格云模式小程序**  
   `npm run build:weapp:cloud`，开发者工具清除数据缓存后进入。

2. **确认已登录**  
   首页/个人页显示当前用户（u0 对应名片），非空白 mock 用户。

3. **打开「AI 匹配」**  
   应看到云端推荐（如林微雨 u1）。若为空：查 `matches`、`user_profiles`、云函数 `match` 是否已部署。

4. **进入名片详情 → 发送约见卡**  
   - 会合点应来自 `meeting_points`（p1/p2/p3），非本地 mp1。
   - 选择时段后发送。

5. **预期结果**  
   - Toast 成功，跳转收件箱；
   - 数据库 `meetups` 新增一条：`fromUserId: u0`，`toUserId: u1`（或所选用户）；
   - 不应再出现「对方用户不存在」（`TARGET_USER_NOT_FOUND`）。

6. **若仍失败**  
   - 控制台查看 `[meetup-send] targetUserId: xxx`；
   - 确认该 id 在 `user_profiles`（act1）与 `users` 中均存在；
   - 确认已部署最新 **meetup**、**match** 云函数（云端安装依赖）。

---

## 随机用户迁移 → u0（P0.13 方案 A）

若首次登录时 auth 创建了随机 `_id`（如 `e8d4c9156a212c280003495a375fb7a9`），而 seed 的 `matches.viewerId` 固定为 `u0`，会导致推荐为空。按以下步骤迁移：

### 步骤

1. 在云开发控制台 **users** 集合中删除随机用户文档（如 `e8d4c9156a212c280003495a375fb7a9`）
2. 删除该用户在 **activity_members** 中的记录（若有）
3. **不要**导入 `users.json`（含空 openid 的 u0，会冲突）
4. 导入 [`seed-import/users.u0.current.json`](../../miniprogram/cloudbase/seed-import/users.u0.current.json)（1 条，已绑定你的 openid）
5. 确认 `user_profiles`（u0 @ act1）、`activity_members`（u0 @ act1）、`matches`（viewerId=u0）已存在
6. 若缺推荐对象，导入 `seed-import/users.demo.json`（u1-u7）
7. 重新部署 **auth**、**match** 云函数，清除小程序缓存后重新登录

### 方案 B（保留随机用户）

若不想迁移到 u0：

1. 保留随机用户，确保其存在 `user_profiles` + `activity_members`（新 auth 登录会自动创建）
2. `match.getRecommendations` 在无 matches 时从 activity_members ∩ user_profiles 生成推荐
3. 不依赖 seed 中 viewerId=u0 的 matches

两种方案由同一套 auth 登录优先级共存。详见 [cloudbase-data-check.md](./cloudbase-data-check.md)。

---

## 文件对照

| 文件 | 用途 |
|------|------|
| `seed/users.json` | 完整 8 用户（含 u0），仅**空库首次**使用 |
| `seed/users.demo.json` | 源数据：仅 u1-u7 |
| `seed-import/users.demo.json` | **重导推荐**：控制台导入此文件 |
| `seed/users.u0.current.json` | 源数据：当前微信用户绑定 u0 |
| `seed-import/users.u0.current.json` | **迁移当前用户**：控制台导入（勿覆盖他人 u0） |
| `seed-import/users.json` | 含 u0，**勿在已有 u0 绑定时导入** |

更多数据一致性规则见：`miniprogram/cloudbase/scripts/check-cloud-seed-consistency.mjs`。
