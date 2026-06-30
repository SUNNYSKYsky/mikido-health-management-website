# 构建公开发布目录 deploy/public-site（仅复制允许的前端资产；不修改原项目）
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$out=Join-Path $root "deploy/public-site"
if(Test-Path $out){ Remove-Item -LiteralPath $out -Recurse -Force }
New-Item -ItemType Directory -Force -Path $out | Out-Null
# 允许的正式页面
$pages=@("index.html","about.html","services.html","health-system.html","japan-medical.html","regenerative.html",
 "golf.html","family-health.html","exam.html","membership.html","health-companion.html","process.html",
 "huijinghui.html","news.html","cases.html","faq.html","contact.html","founder.html","article.html","privacy.html","terms.html")
foreach($p in $pages){
  $src=Join-Path $root $p
  $dest=Join-Path $out $p
  if(Test-Path -LiteralPath $src){
    Copy-Item -Path $src -Destination $dest -Force
    if(-not (Test-Path -LiteralPath $dest)){ throw "页面复制失败: $p" }
  }
}
# 资产目录
foreach($d in @("css","js","assets","admin")){ $src=Join-Path $root $d; if(Test-Path $src){ Copy-Item $src (Join-Path $out $d) -Recurse } }
# 仅复制公开 js（排除真实 config）；保留 *.example.js
# 删除不应进入公开包的内容（防御性）
foreach($bad in @(
  "js/backend-config.js",
  "js/backend-config.local.js",
  "admin/config.js",
  "admin/config.local.js",
  "admin/本地后台直看版.html",
  "admin/本地后台直看版.css",
  "admin/本地后台直看版.js",
  "打开后台本地直看版.bat",
  "backend/supabase/.env.local"
)){
  $f=Join-Path $out $bad
  if(Test-Path $f){ Remove-Item $f -Force }
}
Get-ChildItem -LiteralPath $out -Recurse -Force -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -eq ".env" -or $_.Name -like ".env.*" -or $_.Name -like "*.local.log" } |
  Remove-Item -Force
# 公开包内不保留 local loader。源码可在 localhost 使用 local config，发布包固定走正式公开配置。
$contactOut = Join-Path $out "contact.html"
if(Test-Path $contactOut){
  $html = Get-Content -LiteralPath $contactOut -Raw -Encoding UTF8
  $html = [regex]::Replace($html, '<script>\s*\(function\(\)\{\s*var local[\s\S]*?backend-config\.js[\s\S]*?\}\)\(\);\s*</script>', '<script src="js/backend-config.js" onerror="/* 未配置则优雅降级 */"></script>')
  Set-Content -LiteralPath $contactOut -Value $html -Encoding UTF8
}
$adminOut = Join-Path $out "admin/index.html"
if(Test-Path $adminOut){
  $html = Get-Content -LiteralPath $adminOut -Raw -Encoding UTF8
  $html = [regex]::Replace($html, '<script>\s*\(function\(\)\{\s*var local[\s\S]*?config\.js[\s\S]*?\}\)\(\);\s*</script>', '<script src="config.js" onerror="/* 未配置则停留登录页并提示 */"></script>')
  Set-Content -LiteralPath $adminOut -Value $html -Encoding UTF8
}
$leadOut = Join-Path $out "js/public-lead-form.js"
if(Test-Path $leadOut){
  $js = Get-Content -LiteralPath $leadOut -Raw -Encoding UTF8
  $js = $js -replace ',\s*local_test_only:localMode', ''
  Set-Content -LiteralPath $leadOut -Value $js -Encoding UTF8
}
# robots / sitemap
"User-agent: *`nDisallow: /admin/`nAllow: /`nSitemap: /sitemap.xml" | Set-Content (Join-Path $out "robots.txt") -Encoding UTF8
# 安全 Header 示例随包
Copy-Item (Join-Path $root "deploy/headers") (Join-Path $out "_headers-examples") -Recurse -ErrorAction SilentlyContinue
Write-Host "公开发布目录已生成: $out"
