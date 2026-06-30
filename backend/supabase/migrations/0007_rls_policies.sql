-- 0007 RLS：所有业务表启用；禁止敏感表 USING(true)/WITH CHECK(true)
alter table private.profiles enable row level security;
alter table private.user_roles enable row level security;
alter table private.leads enable row level security;
alter table private.lead_notes enable row level security;
alter table private.lead_tags enable row level security;
alter table private.lead_tag_links enable row level security;
alter table private.lead_status_history enable row level security;
alter table private.audit_logs enable row level security;
alter table private.lead_rate_limits enable row level security;
alter table private.notification_outbox enable row level security;
alter table private.data_retention_jobs enable row level security;
alter table public.articles enable row level security;
alter table public.events enable row level security;
alter table public.site_settings enable row level security;

-- profiles：本人可读；superadmin 可读全部
drop policy if exists profiles_self_read on private.profiles;
create policy profiles_self_read on private.profiles for select
  using (id = auth.uid() or private.is_superadmin());
drop policy if exists profiles_self_update on private.profiles;
create policy profiles_self_update on private.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- user_roles：本人只读自己的角色；仅 superadmin 可写
drop policy if exists roles_self_read on private.user_roles;
create policy roles_self_read on private.user_roles for select
  using (user_id = auth.uid() or private.is_superadmin());
drop policy if exists roles_superadmin_write on private.user_roles;
create policy roles_superadmin_write on private.user_roles for all
  using (private.is_superadmin()) with check (private.is_superadmin());

-- leads：admin+ 全部；consultant 仅自己负责且未删除
drop policy if exists leads_admin_all on private.leads;
create policy leads_admin_all on private.leads for all
  using (private.is_admin()) with check (private.is_admin());
drop policy if exists leads_consultant_read on private.leads;
create policy leads_consultant_read on private.leads for select
  using (private.has_role('consultant') and assigned_to = auth.uid() and deleted_at is null);
drop policy if exists leads_consultant_update on private.leads;
create policy leads_consultant_update on private.leads for update
  using (private.has_role('consultant') and assigned_to = auth.uid() and deleted_at is null)
  with check (private.has_role('consultant') and assigned_to = auth.uid());
-- 注意：anon/authenticated 无 INSERT 策略 → 前端无法插入；写入仅经 submit-lead(service_role)

-- lead_notes：admin+ 全部；consultant 仅自己负责线索
drop policy if exists notes_admin_all on private.lead_notes;
create policy notes_admin_all on private.lead_notes for all
  using (private.is_admin()) with check (private.is_admin());
drop policy if exists notes_consultant on private.lead_notes;
create policy notes_consultant on private.lead_notes for all
  using (private.has_role('consultant') and exists(
    select 1 from private.leads l where l.id = lead_id and l.assigned_to = auth.uid()))
  with check (private.has_role('consultant') and exists(
    select 1 from private.leads l where l.id = lead_id and l.assigned_to = auth.uid()));

-- 标签：admin+ 管理；staff 读
drop policy if exists tags_admin on private.lead_tags;
create policy tags_admin on private.lead_tags for all using (private.is_admin()) with check (private.is_admin());
drop policy if exists tags_read on private.lead_tags;
create policy tags_read on private.lead_tags for select using (private.is_staff());
drop policy if exists taglinks_admin on private.lead_tag_links;
create policy taglinks_admin on private.lead_tag_links for all using (private.is_admin()) with check (private.is_admin());

-- 状态历史：admin+ 读全部；consultant 读自己负责线索
drop policy if exists history_read on private.lead_status_history;
create policy history_read on private.lead_status_history for select
  using (private.is_admin() or (private.has_role('consultant') and exists(
    select 1 from private.leads l where l.id = lead_id and l.assigned_to = auth.uid())));

-- audit_logs：仅 admin+ 读；append-only（无 update/delete 策略；写入经 service_role）
drop policy if exists audit_read on private.audit_logs;
create policy audit_read on private.audit_logs for select using (private.is_admin());

-- rate_limits / outbox / retention：默认无策略 → 仅 service_role 可访问
-- （不创建 anon/authenticated 策略，等同拒绝）

-- public.articles：匿名仅已发布；editor/admin 管理
drop policy if exists articles_public_read on public.articles;
create policy articles_public_read on public.articles for select
  using (status = 'published');
drop policy if exists articles_staff_read_all on public.articles;
create policy articles_staff_read_all on public.articles for select
  using (private.is_admin() or private.has_role('editor'));
drop policy if exists articles_editor_write on public.articles;
create policy articles_editor_write on public.articles for all
  using (private.is_admin() or private.has_role('editor'))
  with check (private.is_admin() or private.has_role('editor'));

-- public.events：匿名仅已发布且公开
drop policy if exists events_public_read on public.events;
create policy events_public_read on public.events for select
  using (status = 'published' and is_public = true);
drop policy if exists events_staff_read_all on public.events;
create policy events_staff_read_all on public.events for select
  using (private.is_admin() or private.has_role('editor'));
drop policy if exists events_editor_write on public.events;
create policy events_editor_write on public.events for all
  using (private.is_admin() or private.has_role('editor'))
  with check (private.is_admin() or private.has_role('editor'));

-- site_settings：匿名仅 is_public；admin 管理
drop policy if exists settings_public_read on public.site_settings;
create policy settings_public_read on public.site_settings for select
  using (is_public = true);
drop policy if exists settings_admin_all on public.site_settings;
create policy settings_admin_all on public.site_settings for all
  using (private.is_admin()) with check (private.is_admin());
