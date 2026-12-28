<#
  Trupi365: build the Android app for Google Play (PowerShell 7, from the project folder).

    .\scripts\app.ps1 -SetupSigning   once: makes the signing key and remembers its password on this PC
    .\scripts\app.ps1                 builds main, signed: release\trupi365-<version>.aab (and .apk to try on a phone)
    .\scripts\app.ps1 -Branch name    the same from another branch, only to try it on a phone

  Needs Git, Node 24 or newer, Java 21 and the Android SDK.
  It works in the files of git only: with unsaved changes it stops and touches nothing.
#>
param(
  [switch]$SetupSigning,
  [string]$Branch = 'main'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$keyFile = Join-Path $HOME 'trupi365-keys' 'trupi365-upload.jks'
$propsFile = Join-Path $root 'android' 'keystore.properties'

$script:n = 0
function Step([string]$text, [int]$total) {
  $script:n++
  Write-Host "[$script:n/$total] $text" -ForegroundColor Cyan
}
function Stop-With([string]$text) {
  Write-Host $text -ForegroundColor Yellow
  exit 1
}
function Run([string]$what, [scriptblock]$cmd) {
  & $cmd
  if ($LASTEXITCODE -ne 0) {
    Write-Host "FAILED: $what (exit code $LASTEXITCODE). Send Claude the lines above." -ForegroundColor Red
    exit 1
  }
}
function Need([string]$tool) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Stop-With "$tool was not found on this PC. Tell Claude, nothing was changed." }
}

if ($SetupSigning) {
  Need 'keytool'
  $isNew = -not (Test-Path $keyFile)
  if ($isNew) { Write-Host 'Choose a password for the new signing key, at least 12 characters. Save it in your password manager.' }
  $password = Read-Host 'Password of the signing key (not shown, stays on this PC)' -MaskInput
  if ($isNew) {
    if ($password.Length -lt 12) { Stop-With 'Too short. Nothing was made.' }
    if ((Read-Host 'The same password again' -MaskInput) -cne $password) { Stop-With 'The two passwords differ. Nothing was made.' }
  }
  # Passed through the environment, so the password never stands in a command line.
  $env:TRUPI365_KEY = $password
  try {
    if ($isNew) {
      Step 'Making the signing key' 3
      New-Item -ItemType Directory -Path (Split-Path $keyFile) -Force | Out-Null
      Run 'keytool -genkeypair' { keytool -genkeypair -keystore $keyFile -alias upload -keyalg RSA -keysize 4096 -validity 10950 -dname 'CN=Trupi365' -storepass:env TRUPI365_KEY }
    } else {
      Step 'The signing key is already there' 3
    }
    Step 'Checking the password against the key' 3
    $about = keytool -list -v -keystore $keyFile -alias upload -storepass:env TRUPI365_KEY 2>&1
    if ($LASTEXITCODE -ne 0) { Stop-With 'Wrong password. Nothing was saved.' }
  } finally {
    Remove-Item Env:TRUPI365_KEY
  }
  Step 'Saving android/keystore.properties (never in git)' 3
  $escaped = $password -replace '\\', '\\'
  @(
    "storeFile=$($keyFile -replace '\\', '/')"
    "storePassword=$escaped"
    'keyAlias=upload'
    "keyPassword=$escaped"
  ) | Set-Content -Path $propsFile -Encoding latin1
  Write-Host ''
  Write-Host "Done. Keep a copy of $keyFile somewhere safe, for example in your password manager." -ForegroundColor Green
  Write-Host 'This line is not secret. Send it to Claude:'
  Write-Host ($about | Select-String 'SHA1:' | Select-Object -First 1).ToString().Trim()
  exit 0
}

'git', 'node', 'npm', 'java' | ForEach-Object { Need $_ }
if (-not (Test-Path $propsFile)) { Stop-With 'There is no signing key yet. Run  .\scripts\app.ps1 -SetupSigning  first.' }
if ([int]((node --version) -replace '^v(\d+).*', '$1') -lt 24) { Stop-With "This needs Node 24 or newer, and this PC has $(node --version). Nothing was changed." }

$total = 5
Step "Getting the latest code of '$Branch'" $total
if (git status --porcelain --untracked-files=no) { Stop-With 'Some files here have changes that are not saved in git. Nothing was touched. Tell Claude about them.' }
Run 'git fetch' { git fetch origin $Branch }
Run "git checkout $Branch" { git checkout $Branch }
Run 'git pull' { git pull --ff-only origin $Branch }

Step 'Installing packages' $total
Run 'npm ci' { npm ci --no-audit --no-fund }

Step 'Building the pages and copying them into the app' $total
Run 'npm run build:app' { npm run build:app }

# Google Play needs a higher number for every upload: the minutes since 1 January 2026.
$now = [datetime]::UtcNow
$code = [int][math]::Floor(($now - [datetime]'2026-01-01').TotalMinutes)
$version = '1.0.' + $now.ToString('yyMMdd.HHmm')
Step "Building and signing version $version (takes a few minutes)" $total
$gradle = if ($IsWindows) { '.\gradlew.bat' } else { './gradlew' }
Push-Location (Join-Path $root 'android')
try { Run 'gradle' { & $gradle bundleRelease assembleRelease "-PversionCode=$code" "-PversionName=$version" --console=plain } } finally { Pop-Location }

Step 'Putting the files in the folder release' $total
$out = Join-Path $root 'release'
New-Item -ItemType Directory -Path $out -Force | Out-Null
$built = Join-Path $root 'android' 'app' 'build' 'outputs'
Copy-Item (Join-Path $built 'bundle' 'release' 'app-release.aab') (Join-Path $out "trupi365-$version.aab")
Copy-Item (Join-Path $built 'apk' 'release' 'app-release.apk') (Join-Path $out "trupi365-$version.apk")

Write-Host ''
Write-Host "Done. For Google Play: $(Join-Path $out "trupi365-$version.aab")" -ForegroundColor Green
if ($Branch -ne 'main') { Write-Host "This is the branch '$Branch'. Only versions from main go to Google Play." -ForegroundColor Yellow }
