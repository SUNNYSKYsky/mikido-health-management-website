$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

Require-LocalPrerequisites
$status = Get-SupabaseStatusSafe
Update-LocalEnvFile -Status $status -CreateIfMissing | Out-Null

$lead = @{
  name = "本地测试用户"
  phone = "19900000001"
  wechat = "LOCAL_TEST_ONLY"
  city = "LOCAL_TEST_ONLY"
  service_interests = @("日本高端精密体检")
  preferred_contact = "phone"
  preferred_time = "LOCAL_TEST_ONLY"
  message = "LOCAL_TEST_ONLY automated local test lead. Do not use real customer data."
  privacy_consent = $true
  contact_consent = $true
  honeypot = ""
  idempotency_key = "LOCAL_TEST_ONLY-" + [guid]::NewGuid().ToString()
  source_page = "/contact.html"
  landing_page = "http://127.0.0.1:8765/contact.html"
  source_channel = "LOCAL_TEST_ONLY"
  referrer = ""
  browser_language = "zh-CN"
  utm = @{}
  privacy_version = "LOCAL_TEST_ONLY"
  local_test_only = $true
}
$headers = @{ "Content-Type"="application/json"; "apikey"=$status.AnonKey }
$result = Invoke-RestMethod -Method Post -Uri ($status.FunctionsBase.TrimEnd("/") + "/submit-lead") -Headers $headers -Body ($lead | ConvertTo-Json -Depth 6) -TimeoutSec 20

$sql = @"
insert into public.site_settings(key,value,is_public)
values ('local_test_notice', '{"marker":"LOCAL_TEST_ONLY","text":"local test only"}', false)
on conflict (key) do update set value = excluded.value, is_public = false, updated_at = now();
insert into public.articles(slug,title,category,excerpt,body_format,body_text,status,published_at)
values ('local-test-article','LOCAL_TEST_ONLY 本地测试文章','LOCAL_TEST_ONLY','LOCAL_TEST_ONLY','plain','LOCAL_TEST_ONLY automated content.','draft', null)
on conflict (slug) do update set title = excluded.title, body_text = excluded.body_text, status = 'draft', updated_at = now();
"@
Invoke-LocalPsql -Sql $sql -NoOutput

Write-Host "本地测试数据已写入 Local Supabase，均带 LOCAL_TEST_ONLY 标记。编号：$($result.data.lead_code)"
