-- 0004 SECURITY DEFINER 辅助函数（固定 search_path，禁动态 SQL）
create or replace function private.has_role(target private.app_role)
returns boolean language sql stable security definer
set search_path = private, pg_temp as $$
  select exists(select 1 from private.user_roles r where r.user_id = auth.uid() and r.role = target);
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer
set search_path = private, pg_temp as $$
  select exists(select 1 from private.user_roles r where r.user_id = auth.uid() and r.role in ('admin','superadmin'));
$$;

create or replace function private.is_superadmin()
returns boolean language sql stable security definer
set search_path = private, pg_temp as $$
  select exists(select 1 from private.user_roles r where r.user_id = auth.uid() and r.role = 'superadmin');
$$;

create or replace function private.is_staff()
returns boolean language sql stable security definer
set search_path = private, pg_temp as $$
  select exists(select 1 from private.user_roles r where r.user_id = auth.uid()
    and r.role in ('superadmin','admin','editor','consultant'));
$$;

-- 当前会话 AAL（用于高风险操作要求 AAL2/MFA）
create or replace function private.current_aal()
returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'aal', 'aal1');
$$;

-- updated_at 自动维护
create or replace function private.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- lead 状态变更写入历史（DB 层兜底）
create or replace function private.log_lead_status_change()
returns trigger language plpgsql security definer
set search_path = private, pg_temp as $$
begin
  if (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    insert into private.lead_status_history(lead_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end; $$;
