# 03 数据库迁移与 RLS 说明
- 迁移文件：backend/supabase/migrations/0001..0009（按序执行）。
- schema：private（敏感）、public（公开）。
- 所有业务表启用 RLS；private 表对 anon/authenticated 撤销权限（双层防御）。
- 关键策略：leads 仅 admin+ 全量、consultant 仅自己负责；audit_logs 仅 admin+ 只读、append-only；
  public.articles/events 匿名仅 published；site_settings 匿名仅 is_public。
- SECURITY DEFINER 函数固定 search_path、禁动态 SQL（has_role/is_admin/fn_create_lead/fn_rate_limit_hit）。
- 权限矩阵见 11_数据权限矩阵.md；字段见 12_数据字段说明.md。
- RLS 测试：backend/supabase/tests/database/rls.test.sql（需本地 Supabase 执行）。
