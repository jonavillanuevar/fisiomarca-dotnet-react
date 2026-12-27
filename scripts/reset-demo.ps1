<#
.SYNOPSIS
    Reinicia FisioMarca con una base de datos limpia (solo datos semilla).

.DESCRIPTION
    Borra los contenedores y el volumen de SQL Server del archivo Compose indicado y vuelve a
    levantar db + api + web. La API aplica migraciones y semilla al arrancar. No se ejecutan
    los tests E2E, así que la base queda solo con los datos de ejemplo (servicios, cuentas
    demo, 14 clientes ficticios y citas de ejemplo).

.PARAMETER Entorno
    demo (por defecto) usa docker-compose.demo.yml (API en Production, imágenes de GHCR o
    build local, web en WEB_PORT o 80). dev usa docker-compose.yml (web en 8080).

.PARAMETER Build
    Fuerza la reconstrucción de las imágenes antes de levantar los contenedores.

.PARAMETER Forzar
    No pide confirmación.

.EXAMPLE
    ./scripts/reset-demo.ps1 -Entorno dev -Build -Forzar
#>
param(
    [ValidateSet('dev', 'demo')]
    [string]$Entorno = 'demo',
    [switch]$Build,
    [switch]$Forzar
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$composeFile = if ($Entorno -eq 'dev') { 'docker-compose.yml' } else { 'docker-compose.demo.yml' }
$composePath = Join-Path $root $composeFile

# docker compose escribe su progreso por stderr; en Windows PowerShell 5.1 eso se convierte
# en error si $ErrorActionPreference es Stop. Se evalúa el código de salida explícitamente.
function Invoke-Docker {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$DockerArgs)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & docker @DockerArgs
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previous
    }
    if ($code -ne 0) {
        throw "docker $($DockerArgs -join ' ') falló (código $code)."
    }
}

Push-Location $root
try {
    if (-not $Forzar) {
        $answer = Read-Host "Se borrarán los contenedores y el volumen de la base ($composeFile). ¿Continuar? (s/N)"
        if ($answer -notmatch '^[sS]') {
            Write-Host 'Cancelado.'
            return
        }
    }

    Invoke-Docker compose -f $composePath down -v --remove-orphans

    $upArgs = @('compose', '-f', $composePath, 'up', '-d')
    if ($Build) { $upArgs += '--build' }
    Invoke-Docker @upArgs

    # Puerto de la web: 8080 en dev; WEB_PORT del entorno o del .env (por defecto 80) en demo.
    $port = 80
    if ($Entorno -eq 'dev') {
        $port = 8080
    } else {
        $webPort = $env:WEB_PORT
        if (-not $webPort) {
            $envPath = Join-Path $root '.env'
            if (Test-Path $envPath) {
                $line = Get-Content $envPath | Where-Object { $_ -match '^\s*WEB_PORT\s*=' } | Select-Object -Last 1
                if ($line) { $webPort = ($line -split '=', 2)[1].Trim().Trim('"', "'") }
            }
        }
        if ($webPort) { $port = [int]$webPort }
    }

    $healthUrl = "http://localhost:$port/api/health"
    $ready = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $healthUrl -TimeoutSec 5
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch {
            Start-Sleep -Seconds 3
        }
    }
    if (-not $ready) {
        throw "La API no respondió en $healthUrl. Revisa los logs con: docker compose -f $composeFile logs"
    }

    Write-Host "Base de datos limpia y lista. Web: http://localhost:$port (health OK)" -ForegroundColor Green
} finally {
    Pop-Location
}
