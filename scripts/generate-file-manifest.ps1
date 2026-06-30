# 生成发布清单（相对路径 + 大小 + SHA256）
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$out=Join-Path $root "deploy/public-site"
$man=Join-Path $root "deploy/release-manifest"
New-Item -ItemType Directory -Force -Path $man | Out-Null
$rows=@("relative_path,size_bytes,sha256")
Get-ChildItem $out -Recurse -File | ForEach-Object {
  $rel=$_.FullName.Substring($out.Length+1); $h=(Get-FileHash $_.FullName -Algorithm SHA256).Hash
  $rows += "$rel,$($_.Length),$h"
}
Set-Content (Join-Path $man "SHA256SUMS.csv") -Value $rows -Encoding UTF8
Write-Host "清单已生成: $man/SHA256SUMS.csv ($($rows.Count-1) 文件)"
