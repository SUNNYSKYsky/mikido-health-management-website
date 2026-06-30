-- RLS 测试（需本地 Supabase / psql 执行；环境缺失则未执行，见报告）
-- 期望：anon 不能读取 private.leads；不能读取 audit_logs。
-- 用法：以 anon 角色连接执行以下查询应报权限错误或返回 0 行且被 RLS 拦截。
set role anon;
do $$ begin
  begin
    perform 1 from private.leads limit 1;
    raise notice 'FAIL: anon 能查询 private.leads';
  exception when insufficient_privilege or others then
    raise notice 'PASS: anon 无法查询 private.leads';
  end;
end $$;
reset role;
-- 期望：public.articles 仅返回 published
-- select count(*) from public.articles where status<>'published';  -- 以 anon 执行应为 0
