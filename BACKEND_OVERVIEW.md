# 后端概览（技术探索 · 非核心展示）

> 本目录为本地后端架构探索与开发记录，**非生产环境，未连接真实业务数据，不构成可直接部署的后台系统**。不包含真实密钥、真实管理员账号、真实客户数据。

- 方向：静态前端 + Supabase（Postgres + Auth + Storage + Edge Functions）。
- 规划要点：private/public 双 schema、RLS 行级权限、四角色、TOTP/AAL2、表单线索（PII 加密思路）、内容/活动/素材管理、审计与通知 outbox。
- 配置：全部为 `*.example` 占位；真实值需在私有环境单独配置（见 backend/supabase/.env.example）。
- 完成度：探索性，不作为本作品集卖点，不代表生产可用。
