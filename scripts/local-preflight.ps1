$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

$root = Get-ProjectRoot
$reportDir = Join-Path $root "docs/backend"
$report = Join-Path $reportDir "本地真实后端环境预检报告.md"
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null

$dockerDesktop = Test-DockerDesktopInstalled
$dockerCmd = Get-CommandSummary "docker" @("--version")
$dockerDaemon = Test-DockerDaemonRunning
$supabaseCmd = Test-ProjectSupabaseCli
$nodeCmd = Get-CommandSummary "node" @("--version")
$pythonCmd = Get-CommandSummary "python" @("--version")
$pyCmd = Get-CommandSummary "py" @("--version")
$psVersion = $PSVersionTable.PSVersion.ToString()

$supabaseDir = Get-SupabaseDir
$hasConfig = Test-Path -LiteralPath (Join-Path $supabaseDir "config.toml")
$hasMigrations = Test-Path -LiteralPath (Join-Path $supabaseDir "migrations")
$hasFunctions = Test-Path -LiteralPath (Join-Path $supabaseDir "functions")
$hasTests = Test-Path -LiteralPath (Join-Path $supabaseDir "tests")
$hasAdminLocal = Test-Path -LiteralPath (Join-Path $root "admin/config.local.js")
$hasSiteLocal = Test-Path -LiteralPath (Join-Path $root "js/backend-config.local.js")
$hasEnvLocal = Test-Path -LiteralPath (Join-Path $supabaseDir ".env.local")
$hasCloudConfig = (Test-Path -LiteralPath (Join-Path $root "admin/config.js")) -or (Test-Path -LiteralPath (Join-Path $root "js/backend-config.js"))

$functionMissing = Test-RequiredFunctionFiles

$sensitivePaths = @()
Get-ChildItem -LiteralPath $root -Recurse -Force -File -ErrorAction SilentlyContinue |
  Where-Object {
    $_.FullName -match '原始未打码|未打码|客户资料|身份证|银行卡|\.pem$|\.key$|secret|service_role|\.env$'
  } |
  Select-Object -First 50 |
  ForEach-Object { $sensitivePaths += $_.FullName.Replace($root + "\", "") }

$allowContinue = $dockerCmd.Available -and $dockerDaemon.Running -and $supabaseCmd.Available -and ($pythonCmd.Available -or $pyCmd.Available) -and $hasConfig -and $hasMigrations -and $hasFunctions
$missing = @()
if (-not $dockerDesktop.Installed) { $missing += "Docker Desktop 未检测到安装路径" }
if (-not $dockerCmd.Available) { $missing += "docker 命令不可用" }
if (-not $dockerDaemon.Running) { $missing += "Docker daemon 未运行" }
if (-not $supabaseCmd.Available) { $missing += "项目内 Supabase CLI 不可用" }
if (-not ($pythonCmd.Available -or $pyCmd.Available)) { $missing += "Python/py 不可用" }
if (-not $hasConfig) { $missing += "backend/supabase/config.toml 缺失" }
if (-not $hasMigrations) { $missing += "backend/supabase/migrations 缺失" }
if (-not $hasFunctions) { $missing += "backend/supabase/functions 缺失" }
if ($functionMissing.Count -gt 0) { $missing += "Edge Function 缺失: $($functionMissing -join ', ')" }

function Row($name,$usable,$version,$required,$missingItem,$rerun,$continue) {
  "| $name | $usable | $version | $required | $missingItem | $rerun | $continue |"
}

$rows = @()
$rows += Row "Docker Desktop" ($(if($dockerDesktop.Installed){"是"}else{"否"})) (($dockerDesktop.Paths -join "<br>") -replace '\|','/') "是" ($(if($dockerDesktop.Installed){"无"}else{"未检测到安装路径"})) "01_首次初始化真实本地后端.bat 或 04_启动真实本地后台.bat" ($(if($dockerDesktop.Installed){"是"}else{"否"}))
$rows += Row "Docker daemon" ($(if($dockerDaemon.Running){"是"}else{"否"})) ($dockerDaemon.Version -replace '\|','/') "是" ($(if($dockerDaemon.Running){"无"}else{$dockerDaemon.Error -replace '\|','/'})) "04_启动真实本地后台.bat" ($(if($dockerDaemon.Running){"是"}else{"否"}))
$rows += Row "Supabase CLI（项目内）" ($(if($supabaseCmd.Available){"是"}else{"否"})) (($supabaseCmd.Version -replace "`r?`n"," ") -replace '\|','/') "是" ($(if($supabaseCmd.Available){"无"}else{"未安装 node_modules/.bin/supabase.cmd"})) "04_启动真实本地后台.bat" ($(if($supabaseCmd.Available){"是"}else{"否"}))
$rows += Row "Node.js" ($(if($nodeCmd.Available){"是"}else{"否"})) (($nodeCmd.Version -replace "`r?`n"," ") -replace '\|','/') "否；仅辅助工具可能需要" ($(if($nodeCmd.Available){"无"}else{"未安装或未加入 PATH"})) "按需重新运行相关脚本" "是"
$rows += Row "Python/py" ($(if($pythonCmd.Available -or $pyCmd.Available){"是"}else{"否"})) ((($pythonCmd.Version + " " + $pyCmd.Version) -replace "`r?`n"," ") -replace '\|','/') "是；用于 127.0.0.1 静态服务" ($(if($pythonCmd.Available -or $pyCmd.Available){"无"}else{"未安装或未加入 PATH"})) "04_启动真实本地后台.bat" ($(if($pythonCmd.Available -or $pyCmd.Available){"是"}else{"否"}))
$rows += Row "PowerShell" "是" $psVersion "是" "无" "当前 shell" "是"
$rows += Row "backend/supabase/config.toml" ($(if($hasConfig){"是"}else{"否"})) "本地文件" "是" ($(if($hasConfig){"无"}else{"缺失"})) "04_启动真实本地后台.bat" ($(if($hasConfig){"是"}else{"否"}))
$rows += Row "migrations/functions/tests" ($(if($hasMigrations -and $hasFunctions -and $hasTests){"是"}else{"否"})) "本地目录" "是" ($(if($hasMigrations -and $hasFunctions -and $hasTests){"无"}else{"目录不完整"})) "04_启动真实本地后台.bat" ($(if($hasMigrations -and $hasFunctions){"是"}else{"否"}))
$rows += Row "local config / local env" ($(if($hasAdminLocal -or $hasSiteLocal -or $hasEnvLocal){"部分存在"}else{"否"})) "本地生成文件" "启动前需要" ($(if($hasAdminLocal -and $hasSiteLocal -and $hasEnvLocal){"无"}else{"将由 01/04 脚本在真实 Supabase Local 启动后生成或更新"})) "01_首次初始化真实本地后端.bat" "代码阶段可继续；真实启动需补齐"
$rows += Row "云端 Supabase 配置" ($(if($hasCloudConfig){"存在"}else{"否"})) "未读取具体值" "本地真实环境不需要" ($(if($hasCloudConfig){"需确认未放入公开包"}else{"无"})) "scripts/security-scan.ps1" "是"
$rows += Row "敏感资料/未打码证书扫描" ($(if($sensitivePaths.Count -gt 0){"发现"}else{"未发现"})) "路径级扫描" "需隔离，不得进入公开包" ($(if($sensitivePaths.Count -gt 0){"见下方清单"}else{"无"})) "scripts/security-scan.ps1" ($(if($sensitivePaths.Count -gt 0){"代码阶段可继续；发布前阻断"}else{"是"}))

$md = @()
$md += "# 本地真实后端环境预检报告"
$md += ""
$md += "生成时间：$(Get-Date -Format s)"
$md += "项目路径：$root"
$md += ""
$md += "## 结论"
if ($allowContinue) {
  $md += "允许进入真实本地启动阶段；仍必须在启动后执行端口 loopback 监听检查、healthcheck、migration 状态检查，不得自动 db reset。"
} else {
  $md += "不允许声明本地真实 Supabase 后端已启动或已验证。当前只允许继续代码、脚本和文档准备。"
}
$md += ""
$md += "## 环境矩阵"
$md += "| 环境名称 | 是否可用 | 版本/位置 | 是否满足本地真实环境启动要求 | 缺失项 | 安装/修复后应重新运行 | 是否允许继续下一阶段 |"
$md += "|---|---|---|---|---|---|---|"
$md += $rows
$md += ""
$md += "## 缺失项"
if ($missing.Count -eq 0) { $md += "无。" } else { $missing | ForEach-Object { $md += "- $_" } }
$md += ""
$md += "## 敏感资料路径级提示"
if ($sensitivePaths.Count -eq 0) {
  $md += "未在路径名层面发现明显敏感文件。"
} else {
  $md += "以下为路径名提示，不展示文件内容；这些文件不得进入 deploy/public-site 或外包交接公开包："
  $sensitivePaths | ForEach-Object { $md += "- $_" }
}
$md += ""
$md += "## V3 执行约束"
$md += "- Deno 未安装不作为 Supabase Local 启动阻塞项；仅影响函数类型检查/单元测试。"
$md += "- 本报告未执行 supabase db reset。"
$md += "- 本报告未启动 Docker/Supabase/Edge Functions，也未验证 Auth、RLS、TOTP。"
$md += "- 若 Docker/Supabase 后续启动成功，必须运行 04_启动真实本地后台.bat 完成端口监听与 healthcheck 检查。"

Set-Content -LiteralPath $report -Value ($md -join "`r`n") -Encoding UTF8
Write-Host "预检报告已生成: $report"
if ($allowContinue) { exit 0 } else { exit 2 }
