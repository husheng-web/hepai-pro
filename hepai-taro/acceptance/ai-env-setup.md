# AI 环境配置说明（DeepSeek 集成）

## 概述

「和拍 Pro」的 AI 能力通过 CloudBase 云函数 `ai` 调用 DeepSeek API。
前端代码不包含任何 API Key，所有 AI 调用经过云函数中转发。

## 需要配置的环境变量

| 变量名 | 说明 | 是否必填 | 默认值 |
|--------|------|----------|--------|
| `DEEPSEEK_API_KEY` | DeepSeek API Key | 否（不填走 fallback） | `''` |
| `DEEPSEEK_BASE_URL` | DeepSeek API 地址 | 否 | `https://api.deepseek.com/v1` |

## 在微信云开发哪里配置

1. 打开微信开发者工具
2. 点击「云开发」- 进入云开发控制台
3. 左侧菜单选择「云函数」
4. 找到 `ai` 云函数，点击「详情」
5. 切换到「环境变量」标签
6. 添加键值对：

```
键: DEEPSEEK_API_KEY
值: sk-your-deepseek-api-key-here
```

7. 保存后重新部署 `ai` 云函数（右键 - 上传并部署：云端安装依赖）

## 不配置 API Key 时的 fallback 行为

如果没有配置 `DEEPSEEK_API_KEY`，AI 云函数会自动走 fallback 规则模板：

| AI 能力 | 无 Key 时的 fallback |
|----------|---------------------|
| **破冰话题** | 根据双方行业、活动场景生成 3 条模板话术 |
| **画像解析** | 从文本关键词（融资、设计、AI 等）提取标签 |
| **匹配理由增强** | 保留原有推荐理由 + 共同标签拼接 |

前端 Toast 提示：「AI 暂不可用，已生成备用话术」

所有主流程（登录、匹配、约见、CRM、扫码）不受影响。

## 如何测试 AI 云函数

### 在微信开发者工具中测试

1. 打开「云开发控制台」-「云函数」
2. 找到 `ai` 云函数
3. 点击「测试」
4. 输入测试参数：

```json
{
  "action": "generateIcebreakers",
  "payload": {
    "currentUser": {
      "name": "张三",
      "title": "产品总监",
      "company": "某科技公司",
      "industry": "AI / SaaS",
      "supply": ["产品设计", "团队管理"],
      "demand": ["投资机会"]
    },
    "targetUser": {
      "name": "李四",
      "title": "创始人",
      "company": "某创业公司",
      "industry": "出海 / 电商",
      "supply": ["海外渠道", "品牌运营"],
      "demand": ["技术方案"]
    },
    "activity": {
      "name": "XDC 2026",
      "scene": "线下会议社交"
    }
  }
}
```

5. 点击「调用」
6. 预期返回：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "text": "...",
        "scene": "opening",
        "tone": "professional"
      }
    ],
    "source": "ai"
  }
}
```

- 如果 `source` 是 `"fallback"`，说明无 Key 或 API 调用失败，已自动回退
- 如果 `source` 是 `"ai"`，说明 DeepSeek 调用成功

## 如何确认前端没有泄露 API Key

1. 在 `src/` 目录下搜索 `DEEPSEEK` 或 `sk-`：应无结果
2. 在 `src/services/aiService.ts` 中，所有 AI 调用使用 `mockAdapter` + cloud routes（`POST /ai/...`）
3. API Key 仅在 `miniprogram/cloudfunctions/ai/index.js` 中通过 `process.env.DEEPSEEK_API_KEY` 读取
4. 云函数日志中不打印完整 Key，仅打印前缀 `sk-***` 和是否配置的状态

## 前端代码中 AI 调用路径

```
前端页面 - aiService - mockAdapter - runCloud - cloud function "ai"
                                                     |
                                                DeepSeek API
                                                     |
                                              返回结构化 JSON
                                                     |
                                              失败 - fallback 模板
```

路由映射（`cloudRoutes.ts`）：

| HTTP 路径 | 云函数名 | Action |
|-----------|---------|--------|
| `POST /ai/icebreakers` | `ai` | `generateIcebreakers` |
| `POST /ai/profile/parse` | `ai` | `parseProfile` |
| `POST /ai/match-reason` | `ai` | `enhanceMatchReason` |
