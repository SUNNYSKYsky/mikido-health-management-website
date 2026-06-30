# 校验 deploy/public-site：必须含 index.html；不得含 backend/.env/SQL 等
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$out=Join-Path $root "deploy/public-site"
$problems=@()
if(-not (Test-Path (Join-Path $out "index.html"))){ $problems += "缺少 index.html" }
foreach($d in @("backend","supabase","docs","tests","scripts","backend/supabase")){ if(Test-Path (Join-Path $out $d)){ $problems += "不应包含: $d" } }
foreach($f in @(
  "js/backend-config.local.js",
  "admin/config.local.js",
  "admin/本地后台直看版.html",
  "admin/本地后台直看版.css",
  "admin/本地后台直看版.js",
  "打开后台本地直看版.bat",
  "backend/supabase/.env.local"
)){
  if(Test-Path (Join-Path $out $f)){ $problems += "不应包含本地文件: $f" }
}
Get-ChildItem $out -Recurse -Include "*.sql","*.env",".env",".env.*","*.local.log" -File -ErrorAction SilentlyContinue | ForEach-Object { $problems += "敏感文件: $($_.FullName)" }
Get-ChildItem -LiteralPath $out -Recurse -File -Include "*.html","*.js","*.css","*.json","*.md","*.txt" -ErrorAction SilentlyContinue |
  Select-String -Pattern "LOCAL_TEST_ONLY","本地后台直看版","界面示例","config.local.js","backend-config.local.js","127.0.0.1","localhost","SUPABASE_SERVICE_ROLE_KEY","PII_ENCRYPTION_KEY","HMAC_SEARCH_KEY","IP_HASH_SALT" -ErrorAction SilentlyContinue |
  ForEach-Object { $problems += "公开包疑似本地/密钥标记: $($_.Path):$($_.LineNumber)" }
if(-not (Test-Path (Join-Path $out "admin/index.html"))){ $problems += "缺少 admin/index.html" }
if($problems.Count -eq 0){ Write-Host "校验通过" ; exit 0 } else { $problems | ForEach-Object { Write-Host "X $_" }; exit 1 }
