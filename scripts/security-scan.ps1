# 安全扫描：扫描项目中不应出现/不应进入公开包的敏感内容。输出 docs/backend/安全扫描报告.md
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$report = Join-Path $root "docs/backend/安全扫描报告.md"
$patterns = @(
  "BEGIN RSA",
  "BEGIN PRIVATE KEY",
  "ssh-rsa",
  "AKIA[0-9A-Z]{16}",
  "SUPABASE_SERVICE_ROLE_KEY\s*[:=]\s*['""]?(?!YOUR_|REPLACE_WITH|PLACEHOLDER|$)[A-Za-z0-9._-]{20,}",
  "service_role\s*[:=]\s*['""]?(?!YOUR_|REPLACE_WITH|PLACEHOLDER|$)[A-Za-z0-9._-]{20,}",
  "password\s*[:=]\s*['""]?(?!YOUR_|REPLACE_WITH|PLACEHOLDER|$)[^'""\s#]{8,}",
  "api[_-]?key\s*[:=]\s*['""]?(?!YOUR_|REPLACE_WITH|PLACEHOLDER|$)[^'""\s#]{12,}",
  "secret\s*[:=]\s*['""]?(?!YOUR_|REPLACE_WITH|PLACEHOLDER|$)[^'""\s#]{12,}"
)
$scanExts = @("*.html","*.js","*.ts","*.css","*.json","*.md","*.sql")
$exclude = @("\_backup-","\node_modules\","\.git\","\deploy\public-site\","\backend\supabase\.local-runtime\")
$localOnlyFiles = @(
  "js\backend-config.local.js",
  "admin\config.local.js",
  "admin\本地后台直看版.html",
  "admin\本地后台直看版.css",
  "admin\本地后台直看版.js",
  "打开后台本地直看版.bat",
  "backend\supabase\.env.local"
)
$hits = New-Object System.Collections.Generic.List[string]
Get-ChildItem -Path $root -Recurse -Include $scanExts -File | Where-Object {
  $p=$_.FullName; -not ($exclude | Where-Object { $p -like "*$_*" })
} | ForEach-Object {
  $rel=$_.FullName.Substring($root.Length+1)
  if($localOnlyFiles -contains $rel){ return }
  if($rel -eq "docs\backend\安全扫描报告.md"){ return }
  if($rel -like "docs\backend\本地真实后端环境预检报告*"){ return }
  $f=$_.FullName; $i=0
  foreach($line in Get-Content -LiteralPath $f -Encoding UTF8){ $i++
    foreach($pat in $patterns){ if($line -match $pat){
      # 排除占位/示例
      if($line -notmatch "YOUR_|example|占位|placeholder|REPLACE_WITH|\.example|Deno\.env\.get|form\.set\(""secret"""){ $hits.Add("$f : 行$i : $pat") }
    }}
  }
}
# 公开包(若已构建)不得含敏感目录
$pub = Join-Path $root "deploy/public-site"
$leaks = @()
if(Test-Path $pub){ foreach($d in @("backend","supabase","docs/backend","tests","scripts",".env")){
  if(Test-Path (Join-Path $pub $d)){ $leaks += $d } } }
if(Test-Path $pub){
  foreach($f in $localOnlyFiles){
    if(Test-Path (Join-Path $pub $f)){ $leaks += $f }
  }
  Get-ChildItem -LiteralPath $pub -Recurse -File -Include "*.html","*.js","*.css","*.json","*.md","*.txt" -ErrorAction SilentlyContinue |
    Select-String -Pattern "LOCAL_TEST_ONLY","本地后台直看版","界面示例","config.local.js","backend-config.local.js","127.0.0.1","localhost","SUPABASE_SERVICE_ROLE_KEY","PII_ENCRYPTION_KEY","HMAC_SEARCH_KEY","IP_HASH_SALT" -ErrorAction SilentlyContinue |
    ForEach-Object { $leaks += "marker:$($_.Path):$($_.LineNumber)" }
}
$localPresent = @()
foreach($f in $localOnlyFiles){
  if(Test-Path (Join-Path $root $f)){ $localPresent += $f }
}
$md = "# 安全扫描报告`n`n生成时间：$(Get-Date -Format s)`n`n## 敏感字符串命中（已排除占位/示例）`n"
if($hits.Count -eq 0){ $md += "无`n" } else { foreach($h in $hits){ $md += "- $h`n" } }
$md += "`n## 公开包敏感目录泄漏检查`n"
if($leaks.Count -eq 0){ $md += "无（或公开包尚未构建）`n" } else { foreach($l in $leaks){ $md += "- 泄漏: $l`n" } }
$md += "`n## 本地配置/密钥文件存在性（仅路径，不读取内容）`n"
if($localPresent.Count -eq 0){ $md += "未发现本地 local config / local secrets 文件。`n" } else { foreach($l in $localPresent){ $md += "- 本地文件存在且应保持 .gitignore / 不进公开包: $l`n" } }
Set-Content -LiteralPath $report -Value $md -Encoding UTF8
Write-Host "安全扫描完成: $report  命中=$($hits.Count) 泄漏=$($leaks.Count)"
if($hits.Count -gt 0 -or $leaks.Count -gt 0){ exit 1 } else { exit 0 }
