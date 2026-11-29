param([string]$deck, [string]$outdir, [int]$width = 1600)
New-Item -ItemType Directory -Force $outdir | Out-Null
Get-ChildItem $outdir -Filter *.png | Remove-Item -Force
$pp = New-Object -ComObject PowerPoint.Application
$pres = $pp.Presentations.Open([string]$deck, $true, $false, $false)
$h = [int]($width * $pres.PageSetup.SlideHeight / $pres.PageSetup.SlideWidth)
$i = 1
foreach ($s in $pres.Slides) { $s.Export([string](Join-Path $outdir ("slide{0:D2}.png" -f $i)), "PNG", $width, $h); $i++ }
$pres.Close()
if ($pp.Presentations.Count -eq 0) { $pp.Quit() }
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($pp) | Out-Null
Write-Output "exported $($i-1)"
