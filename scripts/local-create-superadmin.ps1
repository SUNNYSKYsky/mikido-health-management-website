$ErrorActionPreference = "Stop"
. "$PSScriptRoot\local-backend-common.ps1"

Require-LocalPrerequisites
$status = Get-SupabaseStatusSafe
Update-LocalEnvFile -Status $status -CreateIfMissing | Out-Null

$email = Read-Host "请输入本地管理员邮箱（不会写入文件）"
if (-not ($email -match '^[^@\s]+@[^@\s]+\.[^@\s]+$')) { throw "邮箱格式不合法" }
$secure = Read-Host "请输入本地管理员密码（隐藏输入，不会写入文件）" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
if (-not $password -or $password.Length -lt 12) { throw "密码至少 12 位" }

$headers = @{
  "apikey" = $status.ServiceRoleKey
  "Authorization" = "Bearer $($status.ServiceRoleKey)"
  "Content-Type" = "application/json"
}
$body = @{
  email = $email
  password = $password
  email_confirm = $true
} | ConvertTo-Json

$user = Invoke-RestMethod -Method Post -Uri ($status.ApiUrl.TrimEnd("/") + "/auth/v1/admin/users") -Headers $headers -Body $body -TimeoutSec 20
$password = $null
if (-not $user.id) { throw "Auth Admin API 未返回用户 id" }

$uid = [string]$user.id
$sql = @"
insert into private.profiles(id, display_name, email)
values ('$uid', split_part('$email','@',1), '$email')
on conflict (id) do update set email = excluded.email, updated_at = now();
insert into private.user_roles(user_id, role, created_by)
values ('$uid', 'superadmin', '$uid')
on conflict (user_id, role) do nothing;
"@
Invoke-LocalPsql -Sql $sql -NoOutput
Write-Host "本地 superadmin 已通过 Auth Admin API 创建并写入 private.user_roles。邮箱/密码未写入脚本、日志或报告。"
