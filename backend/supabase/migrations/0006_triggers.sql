-- 0006 触发器
do $$ declare t text;
begin
  foreach t in array array['private.profiles','private.leads','private.lead_notes',
    'private.notification_outbox','private.data_retention_jobs','public.articles','public.events'] loop
    execute format('drop trigger if exists trg_set_updated_at on %s', t);
    execute format('create trigger trg_set_updated_at before update on %s
      for each row execute function private.set_updated_at()', t);
  end loop;
end $$;

drop trigger if exists trg_lead_status_history on private.leads;
create trigger trg_lead_status_history after update on private.leads
  for each row execute function private.log_lead_status_change();
