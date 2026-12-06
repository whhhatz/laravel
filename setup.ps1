# Nightloom one-time setup. Run from the project folder:  .\setup.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

foreach ($d in 'storage\framework\sessions','storage\framework\cache\data','storage\framework\views','storage\logs','storage\app\private','bootstrap\cache') {
    New-Item -ItemType Directory -Force $d | Out-Null
}
if (-not (Test-Path database\database.sqlite)) { New-Item -ItemType File database\database.sqlite | Out-Null }
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

composer update --no-interaction
php artisan key:generate

$email = Read-Host 'Admin email'
$pw    = Read-Host 'Admin password' -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pw))
$env:NL_PW = $plain
$hash = php -r "echo password_hash(getenv('NL_PW'), PASSWORD_BCRYPT);"
Remove-Item Env:NL_PW

$content = Get-Content .env | Where-Object { $_ -notmatch '^NIGHTLOOM_ADMIN_(EMAIL|PASSWORD_HASH)=' }
$content += "NIGHTLOOM_ADMIN_EMAIL=$email"
$content += "NIGHTLOOM_ADMIN_PASSWORD_HASH='$hash'"   # single quotes: bcrypt contains `$`
Set-Content .env $content

php artisan migrate --force
Write-Host "`nDone. Start the store with:  php artisan serve  ->  http://127.0.0.1:8000"
Write-Host "Admin: http://127.0.0.1:8000/admin/login"
