$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$link = Join-Path $root 'cloudfunctions'
$target = (Resolve-Path (Join-Path $root '..\miniprogram\cloudfunctions')).Path

if (Test-Path $link) {
  $item = Get-Item $link -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    Write-Host "Junction already exists: $link"
    exit 0
  }
  throw "Path exists and is not a junction: $link"
}

New-Item -ItemType Junction -Path $link -Target $target | Out-Null
Write-Host "Created junction: $link -> $target"
