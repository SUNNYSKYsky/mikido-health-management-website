-- 0005 索引（性能 + 软删除部分索引）
create index if not exists idx_leads_created_at on private.leads(created_at desc);
create index if not exists idx_leads_status on private.leads(status);
create index if not exists idx_leads_priority on private.leads(priority);
create index if not exists idx_leads_assigned_to on private.leads(assigned_to);
create index if not exists idx_leads_active on private.leads(created_at desc) where deleted_at is null;
create index if not exists idx_leads_phone_hash on private.leads(phone_search_hash);
create index if not exists idx_leads_name_hash on private.leads(name_search_hash);
create index if not exists idx_leads_wechat_hash on private.leads(wechat_search_hash);
create index if not exists idx_lead_notes_lead on private.lead_notes(lead_id);
create index if not exists idx_audit_created on private.audit_logs(created_at desc);
create index if not exists idx_ratelimit_bucket on private.lead_rate_limits(bucket_key, window_start desc);
create index if not exists idx_outbox_pending on private.notification_outbox(status, next_attempt_at) where status in ('pending','failed');
create index if not exists idx_articles_status on public.articles(status);
create index if not exists idx_articles_published on public.articles(published_at desc);
create index if not exists idx_events_status on public.events(status);
create index if not exists idx_events_start on public.events(start_at);
