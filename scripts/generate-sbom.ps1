# 生成 SBOM（依赖清单）。前端固定版本依赖 + Edge 依赖。
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$sbom=Join-Path $root "deploy/release-manifest/SBOM.md"
New-Item -ItemType Directory -Force -Path (Split-Path $sbom) | Out-Null
@"
# SBOM 软件物料清单

| 组件 | 版本 | 用途 | 来源 | 许可证 | 备注 |
|---|---|---|---|---|---|
| @supabase/supabase-js | 2.45.4 | 后台/前端 Supabase 客户端 | esm.sh / jsdelivr (固定版本) | MIT | 生产前建议本地 vendor + SRif |
| Deno std (Web Crypto/标准库) | 运行时内置 | Edge Functions | Deno runtime | MIT | 由 deno.lock 锁定 |

> 注：当前 admin 通过 jsdelivr 固定版本加载 supabase-js；生产前应改为本地 vendor 并加 SRI（见 ADR-010）。
> Edge 依赖在首次 `deno cache`/`supabase functions serve` 后由 deno.lock 锁定真实哈希。
"@ | Set-Content $sbom -Encoding UTF8
Write-Host "SBOM 已生成: $sbom"
