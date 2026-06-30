-- 0009 原子写入 lead + 状态历史 + outbox；以及限流
-- 仅 service_role 调用（Edge submit-lead）。固定 search_path，禁动态 SQL。
create or replace function private.fn_rate_limit_hit(p_bucket text, p_max int, p_window interval)
returns boolean language plpgsql security definer
set search_path = private, pg_temp as $$
declare cnt int;
begin
  delete from private.lead_rate_limits where window_start < now() - p_window;
  select coalesce(sum(count),0) into cnt from private.lead_rate_limits
    where bucket_key = p_bucket and window_start >= now() - p_window;
  if cnt >= p_max then return false; end if;
  insert into private.lead_rate_limits(bucket_key) values (p_bucket);
  return true;
end; $$;

create or replace function private.fn_create_lead(p jsonb)
returns text language plpgsql security definer
set search_path = private, pg_temp as $$
declare v_code text; v_id uuid; v_idem text;
begin
  v_idem := p->>'idempotency_key';
  -- 幂等：相同 idempotency_key 返回已生成编号，不重复创建
  if v_idem is not null then
    select lead_code into v_code from private.leads where internal_flags->>'idem' = v_idem limit 1;
    if v_code is not null then return v_code; end if;
  end if;
  v_code := 'MK-' || to_char(now(),'YYMM') || '-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,10));
  insert into private.leads(
    lead_code, source_page, source_channel, landing_page, referrer, utm, browser_language, city,
    service_interests, preferred_contact,
    name_ciphertext, phone_ciphertext, wechat_ciphertext, message_ciphertext, preferred_time_ciphertext,
    encryption_key_version, name_search_hash, phone_search_hash, wechat_search_hash,
    privacy_consent, privacy_version, contact_consent, status, priority,
    created_by_system, ip_hash, internal_flags
  ) values (
    v_code, p->>'source_page', p->>'source_channel', p->>'landing_page', p->>'referrer',
    coalesce(p->'utm','{}'::jsonb), p->>'browser_language', p->>'city',
    coalesce((select array_agg(x) from jsonb_array_elements_text(p->'service_interests') x),'{}'),
    p->>'preferred_contact',
    p->>'name_ciphertext', p->>'phone_ciphertext', p->>'wechat_ciphertext', p->>'message_ciphertext',
    p->>'preferred_time_ciphertext', (p->>'encryption_key_version')::int,
    p->>'name_search_hash', p->>'phone_search_hash', p->>'wechat_search_hash',
    true, p->>'privacy_version', true, 'new', 'normal',
    'submit-lead', p->>'ip_hash',
    jsonb_build_object(
      'idem', v_idem,
      'local_test_only', coalesce((p->>'local_test_only')::boolean, false)
    )
  ) returning id, lead_code into v_id, v_code;

  insert into private.lead_status_history(lead_id, from_status, to_status) values (v_id, null, 'new');
  insert into private.notification_outbox(lead_id, channel, payload)
    values (v_id, 'webhook', jsonb_build_object(
      'lead_code', v_code,
      'service_interests', coalesce(p->'service_interests','[]'::jsonb),
      'source_page', p->>'source_page',
      'submitted_at', now(),
      'needs_quick_contact', coalesce((p->>'needs_quick_contact')::boolean,false)
    ));
  return v_code;
end; $$;

revoke all on function private.fn_rate_limit_hit(text,int,interval) from public, anon, authenticated;
revoke all on function private.fn_create_lead(jsonb) from public, anon, authenticated;
