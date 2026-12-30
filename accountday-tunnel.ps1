param([switch]$Setup,[switch]$Check)
$ErrorActionPreference='Stop'
$exe=Join-Path $PSScriptRoot '.local\cloudflared.exe'
$dir=Join-Path $env:LOCALAPPDATA 'Accountday'
$stored=Join-Path $dir 'tunnel.dpapi'
$task='Accountday-Cloudflare'
$domain='thaipham.vannv.online'
if (!(Test-Path -LiteralPath $exe) -or (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne '6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264') {throw 'Missing or unverified cloudflared.exe'}
if ($Check) {
  & $exe --version
  $web=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/' -Headers @{Host=$domain} -TimeoutSec 8
  if ($web.StatusCode -ne 200 -or $web.Content -notmatch 'love-192.png') {throw 'Check local app'}
  Write-Output "HTTP $($web.StatusCode) $domain -> 127.0.0.1:3000"
  exit 0
}
if ($Setup) {
  Write-Host "Chi dung tunnel rieng cho $domain -> HTTP 127.0.0.1:3000."
  Write-Host 'Cloudflare > Networking > Tunnels > Overview > Tunnel token'
  $secure=Read-Host 'Dan Tunnel token (khong dan ca lenh cai dat)' -AsSecureString
  $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    if ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) -notmatch '^eyJ[A-Za-z0-9+/=_-]{60,}$') {throw 'Token khong dung dinh dang.'}
  } finally {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)}
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  ConvertFrom-SecureString $secure | Set-Content -LiteralPath $stored -Encoding ASCII
  $action=New-ScheduledTaskAction -Execute "$PSHOME\powershell.exe" -Argument ('-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $PSCommandPath + '"') -WorkingDirectory $PSScriptRoot
  $user=[Security.Principal.WindowsIdentity]::GetCurrent().Name
  $principal=New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
  $settings=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
  $old=Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
  if ($old -and $old.Actions.Arguments -notlike ('*'+$PSCommandPath+'*')) {throw 'Task name already in use'}
  if ($old.State -eq 'Running') {Stop-ScheduledTask -TaskName $task}
  Register-ScheduledTask -TaskName $task -Action $action -Trigger (New-ScheduledTaskTrigger -AtLogOn -User $user) -Principal $principal -Settings $settings -Force | Out-Null
  Start-ScheduledTask -TaskName 'Accountday-Local'
  Start-ScheduledTask -TaskName $task
  for($i=0;$i -lt 12;$i++){
    Start-Sleep -Seconds 3
    try{
      $res=Invoke-WebRequest "https://$domain/" -UseBasicParsing -TimeoutSec 5 -MaximumRedirection 0
      if($res.StatusCode -eq 200 -and $res.Content -match 'love-192.png'){Write-Host "OK https://$domain/";exit 0}
    }catch{}
  }
  throw 'Kiem tra tunnel, DNS va dich vu HTTP 127.0.0.1:3000 trong Cloudflare.'
}
$secure=Get-Content -LiteralPath $stored | ConvertTo-SecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:TUNNEL_TOKEN=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  & $exe tunnel --no-autoupdate run
  exit $LASTEXITCODE
} finally {
  $env:TUNNEL_TOKEN=$null
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
