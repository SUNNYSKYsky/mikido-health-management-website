# 07 通知与 Turnstile 配置
## Turnstile（可选，反垃圾增强）
- 前端：在 backend-config.js 配 TURNSTILE_SITE_KEY，并在表单接入 widget（站点 Key 公开）。
- 后端：Edge Secret 配 TURNSTILE_SECRET_KEY；submit-lead 已实现服务端校验；未配置则跳过但保留限流/蜜罐。
- secret 绝不入前端。
## 通知（可选）
- NOTIFICATION_MODE=disabled|webhook；webhook 配 NOTIFICATION_WEBHOOK_URL。
- 默认最小化：仅咨询编号/服务方向/来源页/时间；NOTIFICATION_INCLUDE_PII 默认 false。
- 未配置：lead 正常保存、不报错、不伪造"已通知"。notification-worker 处理 outbox + 指数退避。
