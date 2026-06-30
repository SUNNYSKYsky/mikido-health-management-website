$ErrorActionPreference = "Stop"

function Get-ProjectRoot {
  return (Split-Path -Parent $PSScriptRoot)
}

function Get-SupabaseDir {
  return (Join-Path (Get-ProjectRoot) "backend/supabase")
}

function Test-ProjectSupabaseCli {
  $root = Get-ProjectRoot
  $pkg = Join-Path $root "node_modules/.bin/supabase.cmd"
  if (Test-Path -LiteralPath $pkg) {
    try {
      $version = (& npx supabase --version 2>&1 | Out-String).Trim()
      return [pscustomobject]@{ Available=$true; Version=$version; Source="project-local npx supabase" }
    } catch {
      return [pscustomobject]@{ Available=$false; Version=""; Source="project-local npx supabase"; Error=$_.Exception.Message }
    }
  }
  return [pscustomobject]@{ Available=$false; Version=""; Source="project-local npx supabase"; Error="node_modules/.bin/supabase.cmd not found" }
}

function Invoke-SupabaseCli {
  param([Parameter(Mandatory=$true)][string[]]$Arguments)
  $root = Get-ProjectRoot
  Push-Location $root
  try {
    $allArgs = @("supabase", "--workdir", "backend/supabase") + $Arguments
    $out = (& npx @allArgs 2>&1 | Out-String)
    if ($LASTEXITCODE -ne 0) { throw $out.Trim() }
    return $out.Trim()
  } finally {
    Pop-Location
  }
}

function Get-CommandSummary {
  param([Parameter(Mandatory=$true)][string]$Name, [string[]]$VersionArgs)
  $cmd = Get-Command $Name -ErrorAction SilentlyContinue
  if (-not $cmd) {
    return [pscustomobject]@{ Name=$Name; Available=$false; Path=""; Version=""; Error="command not found" }
  }
  $version = ""
  if ($VersionArgs) {
    try {
      $version = (& $cmd.Source @VersionArgs 2>&1 | Out-String).Trim()
    } catch {
      $version = "version check failed: $($_.Exception.Message)"
    }
  }
  return [pscustomobject]@{ Name=$Name; Available=$true; Path=$cmd.Source; Version=$version; Error="" }
}

function Test-DockerDesktopInstalled {
  $paths = @(
    "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
    "${env:ProgramFiles(x86)}\Docker\Docker\Docker Desktop.exe",
    "$env:LOCALAPPDATA\Docker\Docker Desktop.exe"
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
  return [pscustomobject]@{ Installed=($paths.Count -gt 0); Paths=$paths }
}

function Test-DockerDaemonRunning {
  $docker = Get-Command docker -ErrorAction SilentlyContinue
  if (-not $docker) { return [pscustomobject]@{ Running=$false; Version=""; Error="docker command not found" } }
  try {
    $server = (& docker info --format "{{.ServerVersion}}" 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $server) {
      return [pscustomobject]@{ Running=$false; Version=""; Error=$server }
    }
    return [pscustomobject]@{ Running=$true; Version=$server; Error="" }
  } catch {
    return [pscustomobject]@{ Running=$false; Version=""; Error=$_.Exception.Message }
  }
}

function Get-ProjectId {
  $config = Join-Path (Get-SupabaseDir) "config.toml"
  if (-not (Test-Path -LiteralPath $config)) { return "supabase" }
  $text = Get-Content -LiteralPath $config -Raw -Encoding UTF8
  if ($text -match '(?m)^\s*project_id\s*=\s*"([^"]+)"') { return $Matches[1] }
  return "supabase"
}

function Get-LocalDbContainerName {
  return "supabase_db_$(Get-ProjectId)"
}

function ConvertTo-FlatText {
  param([object]$Value)
  if ($null -eq $Value) { return "" }
  return ($Value | Out-String).Trim()
}

function Get-SupabaseStatusSafe {
  $cli = Test-ProjectSupabaseCli
  if (-not $cli.Available) { throw "Project-local Supabase CLI not found. Run npm install first." }
  try { $raw = Invoke-SupabaseCli @("status","-o","env") }
  catch { $raw = Invoke-SupabaseCli @("status") }
  return Parse-SupabaseStatus $raw
}

function Parse-SupabaseStatus {
  param([Parameter(Mandatory=$true)][string]$Raw)
  $data = [ordered]@{
    ApiUrl = ""
    StudioUrl = ""
    DbUrl = ""
    InbucketUrl = ""
    AnonKey = ""
    ServiceRoleKey = ""
    EnvNames = @()
    RawFormat = "text"
  }
  foreach ($line in ($Raw -split "`r?`n")) {
    $trim = $line.Trim()
    if (-not $trim) { continue }
    if ($trim -match '^([A-Z0-9_]+)\s*=\s*(.+)$') {
      $name = $Matches[1]
      $value = $Matches[2].Trim('"')
      $data.EnvNames += $name
      switch -Regex ($name) {
        '^(SUPABASE_)?API_URL$|^SUPABASE_URL$' { if (-not $data.ApiUrl) { $data.ApiUrl = $value } }
        'STUDIO' { if (-not $data.StudioUrl) { $data.StudioUrl = $value } }
        'DB_URL|DATABASE_URL' { if (-not $data.DbUrl) { $data.DbUrl = $value } }
        'INBUCKET' { if (-not $data.InbucketUrl) { $data.InbucketUrl = $value } }
        'ANON|PUBLISHABLE' { if (-not $data.AnonKey) { $data.AnonKey = $value } }
        'SERVICE.*ROLE|SERVICE_ROLE' { if (-not $data.ServiceRoleKey) { $data.ServiceRoleKey = $value } }
      }
      continue
    }
    if ($trim -match '^(API URL|Supabase URL)\s*:\s*(.+)$') { $data.ApiUrl = $Matches[2].Trim(); continue }
    if ($trim -match '^Studio URL\s*:\s*(.+)$') { $data.StudioUrl = $Matches[1].Trim(); continue }
    if ($trim -match '^DB URL\s*:\s*(.+)$') { $data.DbUrl = $Matches[1].Trim(); continue }
    if ($trim -match '^Inbucket URL\s*:\s*(.+)$') { $data.InbucketUrl = $Matches[1].Trim(); continue }
    if ($trim -match '^(anon key|ANON_KEY|SUPABASE_ANON_KEY)\s*:\s*(.+)$') {
      $data.AnonKey = $Matches[2].Trim()
      if ($data.EnvNames -notcontains "SUPABASE_ANON_KEY") { $data.EnvNames += "SUPABASE_ANON_KEY" }
      continue
    }
    if ($trim -match '^(service_role key|SERVICE_ROLE_KEY|SUPABASE_SERVICE_ROLE_KEY)\s*:\s*(.+)$') {
      $data.ServiceRoleKey = $Matches[2].Trim()
      if ($data.EnvNames -notcontains "SUPABASE_SERVICE_ROLE_KEY") { $data.EnvNames += "SUPABASE_SERVICE_ROLE_KEY" }
      continue
    }
  }
  if ($data.ApiUrl -and -not ($data.ApiUrl -match '/functions/v1/?$')) {
    $data.FunctionsBase = $data.ApiUrl.TrimEnd("/") + "/functions/v1"
  } else {
    $data.FunctionsBase = $data.ApiUrl
  }
  return [pscustomobject]$data
}

function New-RandomBase64 {
  param([int]$Bytes = 32)
  $buf = New-Object byte[] $Bytes
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buf)
  return [Convert]::ToBase64String($buf)
}

function Read-DotEnvFile {
  param([Parameter(Mandatory=$true)][string]$Path)
  $map = [ordered]@{}
  if (-not (Test-Path -LiteralPath $Path)) { return $map }
  foreach ($line in Get-Content -LiteralPath $Path -Encoding UTF8) {
    if ($line.Trim() -eq "" -or $line.TrimStart().StartsWith("#")) { continue }
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
      $map[$Matches[1]] = $Matches[2].Trim('"')
    }
  }
  return $map
}

function Assert-LocalEnvAllowed {
  param([System.Collections.IDictionary]$Map)
  $allowed = @(
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "LOCAL_SUPABASE_ANON_KEY_NAME",
    "LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME",
    "ALLOWED_ORIGINS",
    "PII_ENCRYPTION_KEY",
    "HMAC_SEARCH_KEY",
    "IP_HASH_SALT",
    "PII_ENC_KEY_VERSION",
    "LOCAL_ENVIRONMENT_MARKER",
    "LOCAL_NOTIFICATION_MODE",
    "NOTIFICATION_MODE",
    "NOTIFICATION_INCLUDE_PII"
  )
  $blocked = New-Object System.Collections.Generic.List[string]
  foreach ($k in $Map.Keys) {
    if ($allowed -notcontains $k) { $blocked.Add($k) }
    if ($k -match 'SMTP|WEBHOOK|PRODUCTION|PROD_|REAL_|DATABASE_PASSWORD|DB_PASSWORD|TURNSTILE_SECRET') { $blocked.Add($k) }
  }
  if ($blocked.Count -gt 0) {
    throw "backend/supabase/.env.local contains disallowed local secret keys: $($blocked -join ', ')"
  }
}

function Set-CurrentUserOnlyAcl {
  param([Parameter(Mandatory=$true)][string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { return }
  $account = "$env:USERDOMAIN\$env:USERNAME"
  & icacls $Path /inheritance:r /grant:r "${account}:F" | Out-Null
}

function Update-LocalEnvFile {
  param([Parameter(Mandatory=$true)]$Status, [switch]$CreateIfMissing)
  $envPath = Join-Path (Get-SupabaseDir) ".env.local"
  if (-not (Test-Path -LiteralPath $envPath) -and -not $CreateIfMissing) {
    throw "Missing backend/supabase/.env.local. Run 01_首次初始化真实本地后端.bat first."
  }
  $map = Read-DotEnvFile $envPath
  Assert-LocalEnvAllowed $map
  if (-not $Status.ApiUrl -or -not $Status.AnonKey -or -not $Status.ServiceRoleKey) {
    throw "Supabase status did not expose local API URL / anon key / service role key. Cannot prepare local server env safely."
  }
  $map["SUPABASE_URL"] = $Status.ApiUrl
  $map["SUPABASE_ANON_KEY"] = $Status.AnonKey
  $map["SUPABASE_SERVICE_ROLE_KEY"] = $Status.ServiceRoleKey
  $map["LOCAL_SUPABASE_ANON_KEY_NAME"] = (($Status.EnvNames | Where-Object { $_ -match 'ANON|PUBLISHABLE' } | Select-Object -First 1) -as [string])
  $map["LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME"] = (($Status.EnvNames | Where-Object { $_ -match 'SERVICE.*ROLE|SERVICE_ROLE' } | Select-Object -First 1) -as [string])
  if (-not $map["LOCAL_SUPABASE_ANON_KEY_NAME"]) { $map["LOCAL_SUPABASE_ANON_KEY_NAME"] = "SUPABASE_ANON_KEY" }
  if (-not $map["LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME"]) { $map["LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME"] = "SUPABASE_SERVICE_ROLE_KEY" }
  if (-not $map["ALLOWED_ORIGINS"]) { $map["ALLOWED_ORIGINS"] = "http://127.0.0.1:8765,http://localhost:8765" }
  if (-not $map["PII_ENCRYPTION_KEY"]) { $map["PII_ENCRYPTION_KEY"] = New-RandomBase64 32 }
  if (-not $map["HMAC_SEARCH_KEY"]) { $map["HMAC_SEARCH_KEY"] = New-RandomBase64 32 }
  if (-not $map["IP_HASH_SALT"]) { $map["IP_HASH_SALT"] = New-RandomBase64 32 }
  if (-not $map["PII_ENC_KEY_VERSION"]) { $map["PII_ENC_KEY_VERSION"] = "1" }
  $map["LOCAL_ENVIRONMENT_MARKER"] = "local-only-mikido"
  if (-not $map["LOCAL_NOTIFICATION_MODE"]) { $map["LOCAL_NOTIFICATION_MODE"] = "disabled" }
  $map["NOTIFICATION_MODE"] = "disabled"
  $map["NOTIFICATION_INCLUDE_PII"] = "false"

  $order = @(
    "LOCAL_ENVIRONMENT_MARKER",
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "LOCAL_SUPABASE_ANON_KEY_NAME",
    "LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME",
    "ALLOWED_ORIGINS",
    "PII_ENCRYPTION_KEY",
    "HMAC_SEARCH_KEY",
    "IP_HASH_SALT",
    "PII_ENC_KEY_VERSION",
    "LOCAL_NOTIFICATION_MODE",
    "NOTIFICATION_MODE",
    "NOTIFICATION_INCLUDE_PII"
  )
  $lines = @(
    "# Local-only server secrets. Do not commit, print, zip, screenshot, or deploy.",
    "# Generated/updated by local backend scripts from the current Supabase CLI status.",
    ""
  )
  foreach ($k in $order) {
    if ($map.Contains($k)) { $lines += "$k=$($map[$k])" }
  }
  Set-Content -LiteralPath $envPath -Value ($lines -join "`r`n") -Encoding UTF8
  Set-CurrentUserOnlyAcl $envPath
  return $envPath
}

function Write-LocalBrowserConfigs {
  param([Parameter(Mandatory=$true)]$Status)
  if (-not $Status.ApiUrl -or -not $Status.AnonKey) {
    throw "Supabase status did not expose local API URL / anon key. Cannot write browser local config."
  }
  $root = Get-ProjectRoot
  $adminCfg = Join-Path $root "admin/config.local.js"
  $siteCfg = Join-Path $root "js/backend-config.local.js"
  $api = $Status.ApiUrl
  $functions = $Status.FunctionsBase
  $anon = $Status.AnonKey
  $siteUrl = "http://127.0.0.1:8765"
  $admin = @"
// Local-only public browser config. Generated by scripts; ignored by git.
window.MIKIDO_ADMIN = {
  SUPABASE_URL: "$api",
  SUPABASE_PUBLISHABLE_KEY: "$anon",
  FUNCTIONS_BASE: "$functions",
  ENVIRONMENT: "local",
  SITE_URL: "$siteUrl",
  IDLE_WARN_MS: 1200000,
  IDLE_LOGOUT_MS: 1800000
};
"@
  $site = @"
// Local-only public browser config. Generated by scripts; ignored by git.
window.MIKIDO_BACKEND = {
  SUPABASE_URL: "$api",
  SUPABASE_PUBLISHABLE_KEY: "$anon",
  TURNSTILE_SITE_KEY: "",
  FUNCTIONS_BASE: "$functions",
  ENVIRONMENT: "local",
  SITE_URL: "$siteUrl",
  TEST_MARKER: "LOCAL_TEST_ONLY",
  ENABLED: true
};
"@
  Set-Content -LiteralPath $adminCfg -Value $admin -Encoding UTF8
  Set-Content -LiteralPath $siteCfg -Value $site -Encoding UTF8
  return [pscustomobject]@{ Admin=$adminCfg; Site=$siteCfg }
}

function Test-RequiredFunctionFiles {
  $dir = Join-Path (Get-SupabaseDir) "functions"
  $names = @("submit-lead","public-content","admin-leads","admin-content","admin-assets","admin-settings","admin-audit","notification-worker","healthcheck")
  $missing = New-Object System.Collections.Generic.List[string]
  foreach ($n in $names) {
    $folder = Join-Path $dir $n
    $entry = Join-Path $folder "index.ts"
    if (-not (Test-Path -LiteralPath $folder)) { $missing.Add("$n directory") }
    elseif (-not (Test-Path -LiteralPath $entry)) { $missing.Add("$n/index.ts") }
  }
  return $missing
}

function Test-LoopbackListeners {
  param([int[]]$Ports)
  $rows = @()
  foreach ($port in $Ports) {
    try {
      $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
      foreach ($c in $conns) {
        $addr = [string]$c.LocalAddress
        $loop = $addr -in @("127.0.0.1","::1")
        $rows += [pscustomobject]@{ Port=$port; LocalAddress=$addr; Loopback=$loop; OwningProcess=$c.OwningProcess }
      }
    } catch {
      $rows += [pscustomobject]@{ Port=$port; LocalAddress="check_failed"; Loopback=$false; OwningProcess="" }
    }
  }
  return $rows
}

function Get-LocalRuntimeDir {
  $dir = Join-Path (Get-SupabaseDir) ".local-runtime"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  return $dir
}

function Require-LocalPrerequisites {
  $docker = Get-Command docker -ErrorAction SilentlyContinue
  $supabase = Test-ProjectSupabaseCli
  $python = Get-Command python -ErrorAction SilentlyContinue
  if (-not $docker) { throw "Docker command is missing. Install/start Docker Desktop, then rerun." }
  $daemon = Test-DockerDaemonRunning
  if (-not $daemon.Running) { throw "Docker daemon is not running. Start Docker Desktop, then rerun." }
  if (-not $supabase.Available) { throw "Project-local Supabase CLI is missing. Run npm install, then rerun." }
  if (-not $python) { throw "Python is missing. Install Python or put it on PATH, then rerun." }
}

function Invoke-LocalPsql {
  param([Parameter(Mandatory=$true)][string]$Sql, [switch]$NoOutput)
  $container = Get-LocalDbContainerName
  $args = @("exec", $container, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-c", $Sql)
  $out = (& docker @args 2>&1 | Out-String)
  if ($LASTEXITCODE -ne 0) { throw $out.Trim() }
  if (-not $NoOutput) { return $out.Trim() }
}
