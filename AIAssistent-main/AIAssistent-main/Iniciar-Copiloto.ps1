$ErrorActionPreference = 'Stop'
$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 3005
$serverProcess = $null
$edgeProcess = $null
$profileDir = $null
$exitCode = 0

function Add-DescendantProcessIds {
    param(
        [int]$ParentId,
        [object[]]$Processes,
        [System.Collections.Generic.List[int]]$Ids
    )

    foreach ($child in $Processes | Where-Object { [int]$_.ParentProcessId -eq $ParentId }) {
        Add-DescendantProcessIds -ParentId ([int]$child.ProcessId) -Processes $Processes -Ids $Ids
        $Ids.Add([int]$child.ProcessId)
    }
}

function Stop-ServerProcessTree {
    param([int]$RootProcessId)

    try {
        $processes = @(Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId)
        $descendantIds = New-Object 'System.Collections.Generic.List[int]'
        Add-DescendantProcessIds -ParentId $RootProcessId -Processes $processes -Ids $descendantIds

        foreach ($processId in $descendantIds) {
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        }
        Stop-Process -Id $RootProcessId -Force -ErrorAction SilentlyContinue
    }
    catch {
        Write-Warning "Nao foi possivel encerrar todos os processos do servidor: $($_.Exception.Message)"
        Stop-Process -Id $RootProcessId -Force -ErrorAction SilentlyContinue
    }
}

try {
    $edgePath = @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if (-not $edgePath) {
        throw 'Microsoft Edge nao foi encontrado. Instale o Edge para usar a janela dedicada.'
    }

    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npm) {
        throw 'Node.js/npm nao foi encontrado. Instale o Node.js e tente novamente.'
    }

    $portProbe = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $port)
    try {
        $portProbe.Start()
    }
    catch {
        throw "A porta $port ja esta em uso. Feche o outro processo que a utiliza e tente novamente."
    }
    finally {
        $portProbe.Stop()
    }

    Set-Location $projectDir
    $needsInstall = -not (Test-Path (Join-Path $projectDir 'node_modules'))
    if (-not $needsInstall) {
        & $npm.Source ls --depth=0 *> $null
        $needsInstall = $LASTEXITCODE -ne 0
    }

    if ($needsInstall) {
        Write-Host 'Instalando as dependencias do projeto (isso pode levar alguns minutos)...'
        & $npm.Source install
        if ($LASTEXITCODE -ne 0) {
            throw 'A instalacao das dependencias falhou.'
        }
    }

    Write-Host 'Iniciando o servidor local...'
    $env:PORT = [string]$port
    $serverProcess = Start-Process -FilePath $env:ComSpec `
        -ArgumentList @('/d', '/c', 'npm run dev') `
        -WorkingDirectory $projectDir `
        -PassThru `
        -NoNewWindow

    $deadline = (Get-Date).AddSeconds(90)
    $serverReady = $false
    while ((Get-Date) -lt $deadline) {
        if ($serverProcess.HasExited) {
            throw 'O servidor terminou antes de ficar pronto. Veja as mensagens exibidas acima.'
        }

        try {
            $health = Invoke-RestMethod -Uri "http://localhost:$port/api/health" -TimeoutSec 2
            if ($health.status -eq 'ok') {
                $serverReady = $true
                break
            }
        }
        catch {
            Start-Sleep -Seconds 1
        }
    }

    if (-not $serverReady) {
        throw 'O servidor nao respondeu dentro de 90 segundos.'
    }

    $profileDir = Join-Path $env:TEMP ("AIAssistent-Edge-" + [guid]::NewGuid().ToString('N'))
    Write-Host "Copiloto aberto em http://localhost:$port. Feche a janela do Edge para encerrar o servidor."
    $edgeProcess = Start-Process -FilePath $edgePath `
        -ArgumentList @(
            "--app=http://localhost:$port",
            "--user-data-dir=$profileDir",
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-background-mode'
        ) `
        -PassThru

    $edgeProcess.WaitForExit()
    Write-Host 'Janela fechada. Encerrando o servidor local...'
}
catch {
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
    $exitCode = 1
}
finally {
    if ($serverProcess) {
        Stop-ServerProcessTree -RootProcessId $serverProcess.Id
    }

    if ($profileDir -and (Test-Path $profileDir)) {
        Remove-Item -LiteralPath $profileDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

exit $exitCode
