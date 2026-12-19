<#
.SYNOPSIS
    Packages FLOOF(TM) by M/s Primova Foods into a single cPanel-ready deployment archive.
    1. Builds the Next.js static export into frontend/out/
    2. Copies static website + /images/floof + .htaccess to dist_cpanel/public_html/
    3. Copies PHP 8.2 REST API (api/), cpanel_setup.php, .env.example, and writable storage dirs into dist_cpanel/public_html/ (excluding live .env & test logs)
    4. Copies backend/database/database.sql + schema + seeders into dist_cpanel/database/
    5. Compresses everything into dist_cpanel/floof-primova-cpanel-deploy.zip
#>

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$FrontendDir = Join-Path $RootDir "frontend"
$BackendDir = Join-Path $RootDir "backend"
$DistDir = Join-Path $RootDir "dist_cpanel"
$NetlifyDir = Join-Path $RootDir "dist_netlify"
$PublicHtmlDir = Join-Path $DistDir "public_html"
$DatabaseOutDir = Join-Path $DistDir "database"
$ZipPath = Join-Path $DistDir "primova-foods-cpanel-deploy.zip"
$NetlifyZipPath = Join-Path $RootDir "primova-foods-netlify-deploy.zip"

Write-Host "=== M/s Primova Foods — cPanel & Netlify Packager ===" -ForegroundColor Magenta

# Clean output directories
if (Test-Path $DistDir) {
    Remove-Item -Recurse -Force $DistDir
}
if (Test-Path $NetlifyDir) {
    Remove-Item -Recurse -Force $NetlifyDir
}
New-Item -ItemType Directory -Force -Path $PublicHtmlDir | Out-Null
New-Item -ItemType Directory -Force -Path $DatabaseOutDir | Out-Null
New-Item -ItemType Directory -Force -Path $NetlifyDir | Out-Null

# Ensure production same-origin build config unless overridden
if (-not $env:NEXT_PUBLIC_API_URL) {
    $env:NEXT_PUBLIC_API_URL = "/api/v1"
}

Write-Host "1. Building static storefront & Admin console (frontend/out)..."
Push-Location $FrontendDir
try {
    & npm run typecheck
    if ($LASTEXITCODE -ne 0) { throw "TypeScript typecheck failed." }
    & npm run build
    if ($LASTEXITCODE -ne 0) { throw "Next.js build/export failed." }
} finally {
    Pop-Location
}

$OutDir = Join-Path $FrontendDir "out"
if (-not (Test-Path $OutDir)) {
    throw "Static export directory frontend/out not found."
}

Write-Host "2. Staging static export into dist_cpanel/public_html/..."
Copy-Item -Path "$OutDir\*" -Destination $PublicHtmlDir -Recurse -Force
if (Test-Path (Join-Path $OutDir ".htaccess")) {
    Copy-Item -Path (Join-Path $OutDir ".htaccess") -Destination (Join-Path $PublicHtmlDir ".htaccess") -Force
}

Write-Host "3. Staging PHP 8.2 REST API & runtime storage (without live .env secrets)..."
Copy-Item -Path (Join-Path $BackendDir "api") -Destination (Join-Path $PublicHtmlDir "api") -Recurse -Force
Copy-Item -Path (Join-Path $BackendDir "cpanel_setup.php") -Destination (Join-Path $PublicHtmlDir "cpanel_setup.php") -Force
Copy-Item -Path (Join-Path $BackendDir ".env.example") -Destination (Join-Path $PublicHtmlDir ".env.example") -Force

$StorageUploads = Join-Path $PublicHtmlDir "storage\uploads"
$StorageLogs = Join-Path $PublicHtmlDir "storage\logs"
New-Item -ItemType Directory -Force -Path $StorageUploads | Out-Null
New-Item -ItemType Directory -Force -Path $StorageLogs | Out-Null
Set-Content -Path (Join-Path $StorageUploads ".gitkeep") -Value ""
Set-Content -Path (Join-Path $StorageLogs ".gitkeep") -Value ""

Write-Host "4. Staging database SQL migrations & seeds..."
Copy-Item -Path (Join-Path $BackendDir "database\*") -Destination $DatabaseOutDir -Recurse -Force
# Also copy database.sql inside public_html/database/ temporarily for 1-click cpanel_setup.php (delete after setup!)
New-Item -ItemType Directory -Force -Path (Join-Path $PublicHtmlDir "database") | Out-Null
Copy-Item -Path (Join-Path $BackendDir "database\database.sql") -Destination (Join-Path $PublicHtmlDir "database\database.sql") -Force

Write-Host "5. Staging standalone Netlify folder (dist_netlify/) & compressing archives..."
Copy-Item -Path "$OutDir\*" -Destination $NetlifyDir -Recurse -Force
if (Test-Path (Join-Path $OutDir "_redirects")) {
    Copy-Item -Path (Join-Path $OutDir "_redirects") -Destination (Join-Path $NetlifyDir "_redirects") -Force
}
if (Test-Path $NetlifyZipPath) {
    Remove-Item -Force $NetlifyZipPath
}
Compress-Archive -Path "$NetlifyDir\*" -DestinationPath $NetlifyZipPath -Force
Compress-Archive -Path "$PublicHtmlDir", "$DatabaseOutDir" -DestinationPath $ZipPath -Force

Write-Host "CPANEL PACKAGE COMPLETE: $ZipPath" -ForegroundColor Green
Write-Host "NETLIFY PACKAGE COMPLETE: $NetlifyDir (and $NetlifyZipPath)" -ForegroundColor Green
