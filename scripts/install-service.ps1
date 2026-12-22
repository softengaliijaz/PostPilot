$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$server = Join-Path $root 'server'
$node = (Get-Command node.exe).Source
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$name = 'PostPilot Daily'
if (-not (Test-Path -LiteralPath (Join-Path $root 'client\dist\index.html'))) {
    throw 'Build the client with npm run build first.'
}
if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
    throw 'PostPilot Daily is already registered.'
}
$action = New-ScheduledTaskAction -Execute $node -Argument 'server.js' -WorkingDirectory $server
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 20 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -Hidden
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Runs the local PostPilot dashboard and daily publishing worker at sign-in.' | Out-Null
Start-ScheduledTask -TaskName $name
