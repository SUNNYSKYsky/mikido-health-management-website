# 静态测试：链接/敏感文件/CTA 基础检查（调用 Python 静态检查或自带逻辑）
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
Write-Host "运行静态检查（建议同时运行 tests/security 与 backend/supabase/tests）..."
& "$PSScriptRoot/security-scan.ps1"
Write-Host "静态测试完成。集成测试需 Supabase CLI/Deno/Docker，见 docs/backend。"
