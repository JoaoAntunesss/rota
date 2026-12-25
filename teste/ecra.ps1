param([string]$que, [string]$a, [int]$x1, [int]$y1, [int]$x2, [int]$y2)
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
if ($que -eq 'teclas') { [System.Windows.Forms.SendKeys]::SendWait($a); exit }
$s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $s.Width, $s.Height
$g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save($a)
$p = $b.GetPixel($x1, $y1); $q = $b.GetPixel($x2, $y2); "$($p.R),$($p.G),$($p.B) $($q.R),$($q.G),$($q.B)"
$m = New-Object System.Drawing.Bitmap $b, 640, ([int](640 * $s.Height / $s.Width)); $f = New-Object System.IO.MemoryStream; $m.Save($f, [System.Drawing.Imaging.ImageFormat]::Jpeg)
"JPG:" + [Convert]::ToBase64String($f.ToArray())
