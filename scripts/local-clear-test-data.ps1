$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

Require-LocalPrerequisites
$sql = @"
with test_leads as (
  select id from private.leads
  where internal_flags->>'local_test_only' = 'true'
     or source_channel = 'LOCAL_TEST_ONLY'
     or privacy_version = 'LOCAL_TEST_ONLY'
)
delete from private.lead_notes where lead_id in (select id from test_leads);
with test_leads as (
  select id from private.leads
  where internal_flags->>'local_test_only' = 'true'
     or source_channel = 'LOCAL_TEST_ONLY'
     or privacy_version = 'LOCAL_TEST_ONLY'
)
delete from private.lead_status_history where lead_id in (select id from test_leads);
with test_leads as (
  select id from private.leads
  where internal_flags->>'local_test_only' = 'true'
     or source_channel = 'LOCAL_TEST_ONLY'
     or privacy_version = 'LOCAL_TEST_ONLY'
)
delete from private.notification_outbox where lead_id in (select id from test_leads);
delete from private.leads
where internal_flags->>'local_test_only' = 'true'
   or source_channel = 'LOCAL_TEST_ONLY'
   or privacy_version = 'LOCAL_TEST_ONLY';
delete from public.articles where slug like 'local-test-%' or body_text ilike '%LOCAL_TEST_ONLY%';
delete from public.events where slug like 'local-test-%' or body_text ilike '%LOCAL_TEST_ONLY%';
delete from public.site_settings where key like 'local_test_%' or value::text ilike '%LOCAL_TEST_ONLY%';
delete from private.lead_tags where name like 'LOCAL_TEST_ONLY_%';
"@
Invoke-LocalPsql -Sql $sql -NoOutput
Write-Host "已清理 LOCAL_TEST_ONLY 测试数据；未 truncate，未删除管理员账户或非测试数据。"
