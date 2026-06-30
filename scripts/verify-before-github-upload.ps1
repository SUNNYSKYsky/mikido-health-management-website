# Pre-GitHub-upload security scan (ASCII messages for encoding safety)
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$bad=@()
foreach($f in @(".env","js/backend-config.js","admin/config.js","config.local.js","backend-config.local.js")){
  if(Test-Path (Join-Path $root $f)){ $bad += "sensitive file: $f" } }
if(Test-Path (Join-Path $root "node_modules")){ $bad += "node_modules present" }
Get-ChildItem $root -Recurse -Include *.html,*.js,*.ts,*.css,*.json,*.md,*.sql -File | Where-Object { $_.FullName -notlike "*\.git\*" } | ForEach-Object {
  $i=0
  foreach($line in Get-Content -LiteralPath $_.FullName -Encoding UTF8){
    $i++
    if($line -match "eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\."){ $bad += ("{0}:{1} possible JWT" -f $_.Name,$i) }
    if($line -match "[A-Za-z]:\\"){ $bad += ("{0}:{1} local abs path" -f $_.Name,$i) }
  }
}
if($bad.Count -eq 0){ Write-Host "[PASS] No risks found. Safe to upload after manual review."; exit 0 }
else { Write-Host "[RISK] Issues found:"; $bad | ForEach-Object { Write-Host ("  X " + $_) }; exit 1 }
