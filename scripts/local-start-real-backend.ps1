$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

$root = Get-ProjectRoot
$supabaseDir = Get-SupabaseDir
$runtime = Get-LocalRuntimeDir

Write-Host "正在执行本地真实后台启动检查..."
& "$PSScriptRoot\local-preflight.ps1" | Out-Null
Require-LocalPrerequisites

$missingFunctions = Test-RequiredFunctionFiles
if ($missingFunctions.Count -gt 0) {
  throw "Edge Function 文件不完整: $($missingFunctions -join ', ')"
}

Push-Location $supabaseDir
try {
  $statusOk = $false
  try {
    $status = Get-SupabaseStatusSafe
    if ($status.ApiUrl) { $statusOk = $true }
  } catch {
    $statusOk = $false
  }
  if (-not $statusOk) {
    Write-Host "Supabase Local 未运行，正在启动（输出已捕获，不打印本地 key）..."
    $startOut = Invoke-SupabaseCli @("start")
    $status = Get-SupabaseStatusSafe
  }
} finally {
  Pop-Location
}

$envPath = Update-LocalEnvFile -Status $status
$configs = Write-LocalBrowserConfigs -Status $status
Write-Host "本地 server env 与浏览器公开 local config 已更新（未打印 key 值）。"

Push-Location $supabaseDir
try {
  $migrationOut = Invoke-SupabaseCli @("migration","list")
  Set-Content -LiteralPath (Join-Path $runtime "migration-status.txt") -Value $migrationOut -Encoding UTF8
} finally {
  Pop-Location
}

$fnPidPath = Join-Path $runtime "functions.pid"
$fnLog = Join-Path $runtime "functions.local.log"
if (-not (Test-Path -LiteralPath $fnPidPath)) {
  $fnArgs = @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-Command",
    "Set-Location -LiteralPath '$root'; npx supabase --workdir 'backend/supabase' functions serve --env-file 'backend/supabase/.env.local' *> '$fnLog'"
  )
  $fnProc = Start-Process -FilePath "powershell.exe" -ArgumentList $fnArgs -WindowStyle Hidden -PassThru
  Set-Content -LiteralPath $fnPidPath -Value $fnProc.Id -Encoding ASCII
  Start-Sleep -Seconds 4
}

$staticPidPath = Join-Path $runtime "static.pid"
$staticLog = Join-Path $runtime "static.local.log"
if (-not (Test-Path -LiteralPath $staticPidPath)) {
  $python = (Get-Command python -ErrorAction Stop).Source
  $staticProc = Start-Process -FilePath $python -ArgumentList @("-m","http.server","8765","--bind","127.0.0.1","--directory",$root) -WindowStyle Hidden -RedirectStandardOutput $staticLog -RedirectStandardError (Join-Path $runtime "static.local.err.log") -PassThru
  Set-Content -LiteralPath $staticPidPath -Value $staticProc.Id -Encoding ASCII
  Start-Sleep -Seconds 2
}

$ports = @(54321,54322,54323,54324,8765)
$listeners = Test-LoopbackListeners -Ports $ports
$nonLoopback = @($listeners | Where-Object { -not $_.Loopback })
$netReport = Join-Path $runtime "network-listeners.csv"
$listeners | Export-Csv -LiteralPath $netReport -NoTypeInformation -Encoding UTF8
if ($nonLoopback.Count -gt 0) {
  Write-Host "Docker/Supabase 服务存在非 loopback 监听，网络隔离待处理。详见: $netReport"
} else {
  Write-Host "已检查监听地址：未发现关键端口非 loopback 监听。"
}

try {
  $headers = @{ apikey = $status.AnonKey }
  $health = Invoke-RestMethod -Method Get -Uri ($status.FunctionsBase.TrimEnd("/") + "/healthcheck") -Headers $headers -TimeoutSec 10
  Set-Content -LiteralPath (Join-Path $runtime "healthcheck.json") -Value ($health | ConvertTo-Json -Depth 5) -Encoding UTF8
  Write-Host "Edge Functions healthcheck 已返回。"
} catch {
  Write-Host "Edge Functions healthcheck 未通过：$($_.Exception.Message)"
}

Write-Host "本地后台入口：http://127.0.0.1:8765/admin/"
Write-Host "警告：仅限本机本地测试，禁止提交真实客户资料。"
Start-Process "http://127.0.0.1:8765/admin/"
