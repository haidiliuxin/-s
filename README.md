# 一句话选电影（DeepSeek AI 推荐版）

## 功能
- 用户输入一句话情绪/需求（如“今天很累想看治愈的”）
- 后端调用 DeepSeek 做更强 NLU 与个性化理由生成
- 返回 2-3 部电影 + 个性化推荐理由
- 一键跳转腾讯视频/爱奇艺/优酷/哔哩哔哩搜索播放页
- 当 DeepSeek 不可用时自动回退到规则引擎

## 运行
```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)

## 环境变量
- `DEEPSEEK_API_KEY`: 必填（启用 DeepSeek 推荐）
- `DEEPSEEK_MODEL`: 可选，默认 `deepseek-chat`
- `DEEPSEEK_BASE_URL`: 可选，默认 `https://api.deepseek.com`
- `PORT`: 可选，默认 `3000`

## 接口
`POST /api/recommend`

请求示例：
```json
{
  "text": "今天很累想看治愈的",
  "userId": "demo-user"
}
```

返回字段：
- `inferred`: AI识别到的情绪与需求
- `recommendations`: 2-3 部电影、推荐理由、平台链接
- `mode`: `deepseek` 或 `fallback`

## 说明
- 历史偏好当前保存在服务内存中（重启后清空）
- 平台链接采用“片名搜索直达”，便于快速找到对应播放页
