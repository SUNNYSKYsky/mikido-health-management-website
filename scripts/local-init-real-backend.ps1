$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

Write-Host "首次初始化只用于空白本地 Supabase 环境；不会自动 reset 数据库。"
& "$PSScriptRoot\local-preflight.ps1" | Out-Null
Require-LocalPrerequisites

$root = Get-ProjectRoot
$supabaseDir = Get-SupabaseDir

Push-Location $supabaseDir
try {
  $running = $false
  try { $status = Get-SupabaseStatusSafe; if ($status.ApiUrl) { $running = $true } } catch { $running = $false }
  if (-not $running) {
    Write-Host "正在启动 Supabase Local（输出已捕获，不打印本地 key）..."
    $startOut = Invoke-SupabaseCli @("start")
    $status = Get-SupabaseStatusSafe
  }
} finally {
  Pop-Location
}

$dataCheckSql = @"
select
  coalesce((select count(*) from private.leads), 0) +
  coalesce((select count(*) from public.articles), 0) +
  coalesce((select count(*) from public.events), 0) +
  coalesce((select count(*) from public.site_settings), 0) as app_rows;
"@
$existingRows = $null
try {
  $out = Invoke-LocalPsql -Sql $dataCheckSql
  if ($out -match '(\d+)') { $existingRows = [int]$Matches[1] }
} catch {
  $existingRows = $null
}

if ($existingRows -ne $null -and $existingRows -gt 0) {
  throw "检测到本地数据库已有应用数据（约 $existingRows 行）。已停止；不会自动清空或 reset。"
}

Write-Host "如这是首次空白初始化，可输入准确短语以执行 supabase db reset --no-seed。"
$confirm = Read-Host "请输入：允许重置本地数据库"
if ($confirm -ne "允许重置本地数据库") {
  throw "未确认重置，本次初始化已停止；未执行 db reset。"
}

Push-Location $supabaseDir
try {
  $resetOut = Invoke-SupabaseCli @("db","reset","--no-seed")
} finally {
  Pop-Location
}

$envPath = Update-LocalEnvFile -Status $status -CreateIfMissing
$configs = Write-LocalBrowserConfigs -Status $status
Write-Host "首次初始化完成：已应用 migrations，并生成本地 env/config（未打印 key 值）。"
Write-Host "下一步：运行 scripts\local-create-superadmin.ps1 创建本地管理员；随后运行 04_启动真实本地后台.bat。"
