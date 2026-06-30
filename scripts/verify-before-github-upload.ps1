# GitHub 上传前安全扫描
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$bad=@()
foreach($f in @(".env","js/backend-config.js","admin/config.js","config.local.js","backend-config.local.js")){ if(Test-Path (Join-Path $root $f)){ $bad += "敏感文件: $f" } }
if(Test-Path (Join-Path $root "node_modules")){ $bad += "node_modules" }
Get-ChildItem $root -Recurse -Include *.html,*.js,*.ts,*.css,*.json,*.md,*.sql -File | Where-Object { $_.FullName -notlike "*\.git\*" } | ForEach-Object {
  $i=0; foreach($line in Get-Content -LiteralPath $_.FullName -Encoding UTF8){ $i++
    if($line -match "eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\."){ $bad += "$($_.Name):$i JWT" }
    if($line -match "[A-Za-z]:\\"){ $bad += "$($_.Name):$i 本机绝对路径" }
  }
}
if($bad.Count -eq 0){ Write-Host "[通过] 未发现风险，可人工复核后上传。"; exit 0 } else { Write-Host "[风险]:"; $bad | ForEach-Object { Write-Host "  X $_" }; exit 1 }
