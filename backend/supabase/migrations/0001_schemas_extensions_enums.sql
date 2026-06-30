-- 0001 schemas / extensions / enums
-- 双 schema 隐私分层：private(敏感) / public(已发布公开内容)
create schema if not exists private;
-- public schema 已存在
create extension if not exists pgcrypto;   -- gen_random_uuid / gen_random_bytes

-- 业务枚举
do $$ begin
  create type private.app_role as enum ('superadmin','admin','editor','consultant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type private.lead_status as enum
    ('new','assigned','contacted','following_up','appointment_set','closed_won','closed_lost','invalid','spam');
exception when duplicate_object then null; end $$;

do $$ begin
  create type private.lead_priority as enum ('low','normal','high','urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.content_status as enum ('draft','published','archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type private.outbox_status as enum ('pending','sent','failed','dead');
exception when duplicate_object then null; end $$;
