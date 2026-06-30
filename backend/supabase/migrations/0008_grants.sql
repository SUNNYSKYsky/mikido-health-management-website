-- 0008 schema 授权与最小权限
-- private schema 不对匿名/登录用户开放使用权（双层防御，叠加 RLS 与 Data API 不暴露 private）
revoke all on schema private from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;
revoke all on all functions in schema private from anon, authenticated, public;

-- public schema：允许读取受 RLS 限制的公开表
grant usage on schema public to anon, authenticated;
grant select on public.articles, public.events, public.site_settings to anon, authenticated;

-- 角色判断函数：仅 authenticated 可执行（RLS 内部调用）
grant execute on function private.has_role(private.app_role) to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_superadmin() to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.current_aal() to authenticated;

-- service_role（Edge Functions 使用）默认拥有完全权限，无需额外 grant。
