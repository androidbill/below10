# Cuts every app icon from Assets/below10-icon.png. Run again if that picture changes.
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot
$art = [System.Drawing.Image]::FromFile("$root/Assets/below10-icon.png")

# size: pixels. scale: how much of the square the art fills. round: cut the black corners away.
function Save-Icon($name, [int]$size, [double]$scale = 1, [switch]$round) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $side = [single]($size * $scale)
  $at = [single](($size - $side) / 2)
  if ($round) {
    # Matches the outer edge of the gold frame.
    $d = [single]($side * 0.40)
    $end = [single]($at + $side - $d)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($at, $at, $d, $d, 180, 90)
    $path.AddArc($end, $at, $d, $d, 270, 90)
    $path.AddArc($end, $end, $d, $d, 0, 90)
    $path.AddArc($at, $end, $d, $d, 90, 90)
    $path.CloseFigure()
    $brush = New-Object System.Drawing.TextureBrush $art
    $brush.WrapMode = 'TileFlipXY'
    $brush.TranslateTransform($at, $at)
    $brush.ScaleTransform($side / $art.Width, $side / $art.Height)
    $g.FillPath($brush, $path)
    $brush.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Black)
    $g.DrawImage($art, $at, $at, $side, $side)
  }
  $bmp.Save("$root/public/$name", [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

Save-Icon 'icon-192.png' 192 -round
Save-Icon 'icon-512.png' 512 -round
# Android crops this one to its own shape, so the art sits well inside the edges.
Save-Icon 'icon-maskable-512.png' 512 0.76
# iPhone rounds the corners itself and wants no transparency.
Save-Icon 'apple-touch-icon.png' 180 0.94
Save-Icon 'favicon.png' 64 -round
$art.Dispose()
