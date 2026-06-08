Add-Type -AssemblyName System.Drawing
$src = Join-Path $PSScriptRoot '..\src\assets\figma\login\brand-logo-source.png'
$out = Join-Path $PSScriptRoot '..\src\assets\figma\login\brand-logo.png'
$bmp = [System.Drawing.Bitmap]::FromFile((Resolve-Path $src))
$result = New-Object System.Drawing.Bitmap $bmp.Width, $bmp.Height
for ($y = 0; $y -lt $bmp.Height; $y++) {
  for ($x = 0; $x -lt $bmp.Width; $x++) {
    $c = $bmp.GetPixel($x, $y)
    if ($c.R -lt 45 -and $c.G -lt 45 -and $c.B -lt 45) {
      $result.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
    }
    else {
      $result.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, 178, 0, 115))
    }
  }
}
$result.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$result.Dispose()
Write-Host "wrote $out"
