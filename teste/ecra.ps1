param([string]$que, [string]$a, [int]$x1, [int]$y1, [int]$x2, [int]$y2)
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
if ($que -eq 'teclas') { [System.Windows.Forms.SendKeys]::SendWait($a); exit }
if ($que -eq 'instalar') { # carrega no botão do instalador, que está centrado no ecrã
  Add-Type -Name R -Namespace U -MemberDefinition '[DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);'
  $e = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point (($e.Width - 640) / 2 + 130), (($e.Height - 400) / 2 + 292)
  Start-Sleep -Milliseconds 200; [U.R]::mouse_event(2, 0, 0, 0, 0); [U.R]::mouse_event(4, 0, 0, 0, 0); exit }
$s = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $s.Width, $s.Height
$g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save($a)
$p = $b.GetPixel($x1, $y1); $q = $b.GetPixel($x2, $y2); "$($p.R),$($p.G),$($p.B) $($q.R),$($q.G),$($q.B)"
$m = New-Object System.Drawing.Bitmap $b, 640, ([int](640 * $s.Height / $s.Width)); $f = New-Object System.IO.MemoryStream; $m.Save($f, [System.Drawing.Imaging.ImageFormat]::Jpeg)
"JPG:" + [Convert]::ToBase64String($f.ToArray())
