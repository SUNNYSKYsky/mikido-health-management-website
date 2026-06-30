$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root

Write-Host "继续执行本地后端安装/启动检查..."

if (-not (Test-Path -LiteralPath "node_modules/.bin/supabase.cmd")) {
  Write-Host "项目内 Supabase CLI 缺失，正在按 package-lock 恢复 npm 依赖..."
  npm ci --registry https://registry.npmjs.org/
}

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "scripts\local-preflight.ps1"
if ($LASTEXITCODE -notin @(0,2)) { exit $LASTEXITCODE }

try {
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "scripts\local-start-real-backend.ps1"
  exit $LASTEXITCODE
} catch {
  Write-Host "继续启动失败：$($_.Exception.Message)"
  Write-Host "请确认 Docker Desktop 已完成安装、许可确认，并且 Docker daemon 正在运行。"
  exit 1
}
