# ADR-004 RLS 与角色权限模型

## 角色
superadmin / admin / editor / consultant，来源 `private.user_roles`（不信任客户端传入）。

## 模型
- 所有业务表启用 RLS，禁止 USING(true)/WITH CHECK(true) 用于敏感表，禁止关闭 RLS。
- anon：仅 public 已发布内容 + 公开 settings（经函数）；不可访问 private.*。
- consultant：仅 assigned_to=自己 的 leads 与其备注；有限状态更新；不可导出。
- editor：articles/events/公开素材；不可读 leads/审计。
- admin：全部 leads + 内容 + 设置 + 导出 + 一般审计；不可授予 superadmin。
- superadmin：全部 + 角色管理。
- 权限判断由 Auth + user_roles + Edge Function 三处，UI 隐藏按钮仅辅助。

## 验收
RLS 测试矩阵（见 tests/security 与 backend/supabase/tests/database）。
