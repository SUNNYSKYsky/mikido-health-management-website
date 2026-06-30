-- 0003 public 表（仅已发布公开内容；字段严格受限）
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  category text,
  excerpt text check (excerpt is null or char_length(excerpt) <= 500),
  cover_asset_id uuid,
  body_format text not null default 'plain' check (body_format in ('plain','markdown')),
  body_text text,                                  -- 仅纯文本/受限 Markdown；禁任意 HTML
  status public.content_status not null default 'draft',
  is_pinned boolean not null default false,
  published_at timestamptz,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  event_type text,
  excerpt text check (excerpt is null or char_length(excerpt) <= 500),
  cover_asset_id uuid,
  city text,
  start_at timestamptz, end_at timestamptz,
  is_public boolean not null default false,
  status public.content_status not null default 'draft',
  signup_url text check (signup_url is null or signup_url ~ '^https?://'),
  body_format text not null default 'plain' check (body_format in ('plain','markdown')),
  body_text text,
  is_pinned boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  constraint chk_event_time check (end_at is null or start_at is null or end_at >= start_at)
);

create table if not exists public.site_settings (
  key text primary key check (char_length(key) <= 80),
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,        -- 仅 is_public 行可匿名读取
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
