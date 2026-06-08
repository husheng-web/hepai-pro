# P1.1 真机扫码测试二维码

本目录包含 3 张用于真机扫码验收的测试二维码图片。

## 文件清单

| 文件 | 二维码内容 | 测试场景 |
|------|-----------|----------|
| `qr-user-u1.png` | `hepai://user/u1` | 用户名片码 |
| `qr-activity-act1.png` | `hepai://activity/act1` | 活动邀请码 |
| `qr-meetup-m1.png` | `hepai://meetup/m1` | 约见相认码 |

---

## 真机扫码测试步骤

### 准备工作

1. 确保已执行 `npm run build:weapp:cloud`（build 通过）
2. 在微信开发者工具中点击「预览」→ 生成真机预览二维码
3. 手机扫码打开小程序
4. 将本目录中的 3 张测试二维码发送到手机（微信文件传输 / 电脑端打开图片用手机扫）

### 测试 1：用户名片码 `qr-user-u1.png`

1. 用手机打开 `qr-user-u1.png`（或将其显示在另一台设备屏幕上）
2. 在小程序中点击首页顶部 **扫码图标**
3. 对准二维码扫描
4. **预期结果**：自动跳转到名片详情页 `/packageCrm/pages/card-detail/index?id=u1`

### 测试 2：活动邀请码 `qr-activity-act1.png`

1. 扫描 `qr-activity-act1.png`
2. **预期结果**：自动跳转到 `/pages/activity-switch/index?activityId=act1`

### 测试 3：约见相认码 `qr-meetup-m1.png`

1. 扫描 `qr-meetup-m1.png`
2. **预期结果**：自动跳转到 `/packageMeetup/pages/meetup-detail/index?id=m1`

### 测试 4：取消扫码

1. 点击首页扫码图标
2. 扫码页调起摄像头后 → 点返回/取消
3. **预期结果**：Toast 显示「已取消扫码」，自动回到上一页

### 测试 5：无效码

1. 扫描任意非 hepai 格式的二维码（如普通网址二维码）
2. **预期结果**：显示「无法识别」页面 + 「重新扫码」按钮 + 「返回」按钮

---

## 验收通过标准

| # | 场景 | 通过标准 |
|---|------|----------|
| 1 | 扫描 `qr-user-u1.png` | 跳转名片详情页 |
| 2 | 扫描 `qr-activity-act1.png` | 跳转活动切换页 |
| 3 | 扫描 `qr-meetup-m1.png` | 跳转约见详情页 |
| 4 | 取消扫码 | Toast「已取消扫码」+ 返回上一页 |
| 5 | 扫描无效码 | 显示错误 UI + 可重新扫码 |
| 6 | 无白屏/崩溃 | 所有操作无白屏 |

---

## 二维码格式说明

所有测试二维码使用统一的 `hepai://` URI Scheme 格式：

```
hepai://<类型>/<目标ID>
```

| 类型 | 示例 | 跳转目标 |
|------|------|----------|
| `user` | `hepai://user/u1` | 名片详情页 |
| `activity` | `hepai://activity/act1` | 活动切换页 |
| `meetup` | `hepai://meetup/m1` | 约见详情页 |

也支持 JSON 格式（不在本次图片测试范围内，可在开发者工具中模拟测试）：

```json
{"type": "user_card", "userId": "u1"}
```

---

## 开发者工具测试

在微信开发者工具中，`Taro.scanCode` 会弹出模拟扫码输入框。可以直接粘贴以下内容来模拟扫码：

- 名片码：`hepai://user/u1`
- 活动码：`hepai://activity/act1`
- 相认码：`hepai://meetup/m1`

开发模式下，scan 页面底部还会显示「开发测试」面板，可直接点击模拟按钮。
