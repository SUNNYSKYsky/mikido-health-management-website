# 扫描超过 2MB 的图片（不修改原图），输出清单
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$rows=@("file,size_MB")
Get-ChildItem (Join-Path $root "assets") -Recurse -Include *.jpg,*.jpeg,*.png,*.webp -File |
  Where-Object { $_.Length -gt 2MB } | ForEach-Object { $rows += "$($_.FullName.Substring($root.Length+1)),$([math]::Round($_.Length/1MB,2))" }
$dest=Join-Path $root "docs/backend/大图清单.csv"
Set-Content $dest -Value $rows -Encoding UTF8
Write-Host "大图清单: $dest ($($rows.Count-1) 个 >2MB)"
