-- 0002 private 表（敏感数据；前端永不直连）
create table if not exists private.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role private.app_role not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  primary key (user_id, role)
);

create table if not exists private.leads (
  id uuid primary key default gen_random_uuid(),
  lead_code text not null unique,                 -- 不可预测编号
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 来源（非 PII）
  source_page text, source_channel text, landing_page text,
  referrer text, utm jsonb not null default '{}'::jsonb,
  browser_language text,
  city text check (city is null or char_length(city) <= 50),
  service_interests text[] not null default '{}',
  preferred_contact text check (preferred_contact in ('phone','wechat','other') or preferred_contact is null),
  -- PII 密文（AES-GCM，应用层加密；DB 不存明文）
  name_ciphertext text, phone_ciphertext text, wechat_ciphertext text,
  message_ciphertext text, preferred_time_ciphertext text,
  encryption_key_version int,
  -- 精确搜索摘要（HMAC，不可反推）
  name_search_hash text, phone_search_hash text, wechat_search_hash text,
  -- 同意
  privacy_consent boolean not null,
  privacy_version text,
  contact_consent boolean not null,
  -- 业务
  status private.lead_status not null default 'new',
  priority private.lead_priority not null default 'normal',
  assigned_to uuid references auth.users(id),
  first_contacted_at timestamptz,
  closed_at timestamptz,
  deleted_at timestamptz,
  created_by_system text,
  internal_flags jsonb not null default '{}'::jsonb,
  ip_hash text,                                   -- 加盐哈希，非原始 IP
  constraint chk_consents check (privacy_consent = true and contact_consent = true)
);

create table if not exists private.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references private.leads(id) on delete cascade,
  author_id uuid references auth.users(id),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_deleted boolean not null default false
);

create table if not exists private.lead_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 30),
  color text,
  created_at timestamptz not null default now()
);

create table if not exists private.lead_tag_links (
  lead_id uuid not null references private.leads(id) on delete cascade,
  tag_id uuid not null references private.lead_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lead_id, tag_id)
);

create table if not exists private.lead_status_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references private.leads(id) on delete cascade,
  from_status private.lead_status,
  to_status private.lead_status not null,
  changed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists private.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,    -- 禁止写入完整 PII / 密钥 / Token
  correlation_id text,
  created_at timestamptz not null default now()
);

create table if not exists private.lead_rate_limits (
  id uuid primary key default gen_random_uuid(),
  bucket_key text not null,                        -- hmac(phone) 或 hash(ip)
  window_start timestamptz not null default now(),
  count int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists private.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references private.leads(id) on delete set null,
  channel text not null default 'webhook',
  payload jsonb not null default '{}'::jsonb,      -- 最小化，默认不含完整 PII
  status private.outbox_status not null default 'pending',
  attempts int not null default 0,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.data_retention_jobs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  purge_after interval,                            -- 由公司确认；默认 NULL = 不自动永久删除
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
