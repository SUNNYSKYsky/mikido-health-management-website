-- 仅本地/测试用 seed（禁用于生产；不含真实账号/PII）
-- 仅允许用户主动选择填充；所有数据必须带 LOCAL_TEST_ONLY 标记。
-- 不要把本文件改名为默认 seed.sql，也不要随 supabase db reset 自动执行。
insert into private.lead_tags(name) values ('LOCAL_TEST_ONLY_高意向') on conflict do nothing;
insert into private.lead_tags(name) values ('LOCAL_TEST_ONLY_需回访') on conflict do nothing;
insert into public.site_settings(key,value,is_public) values
 ('local_test_contact_note', '{"marker":"LOCAL_TEST_ONLY","text":"LOCAL_TEST_ONLY 本地测试提示"}', false)
 on conflict (key) do nothing;
insert into public.site_settings(key,value,is_public) values
 ('local_test_footer_copyright', '{"marker":"LOCAL_TEST_ONLY","text":"LOCAL_TEST_ONLY"}', false)
 on conflict (key) do nothing;
insert into public.articles(slug,title,category,excerpt,body_format,body_text,status,published_at)
 values ('local-test-sample-article','LOCAL_TEST_ONLY 示例文章','LOCAL_TEST_ONLY','LOCAL_TEST_ONLY','plain',
   'LOCAL_TEST_ONLY automated local content. Do not publish.','draft', null)
 on conflict (slug) do nothing;
