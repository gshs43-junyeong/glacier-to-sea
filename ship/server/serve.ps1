# Windows PowerShell 5.1 and later. ASCII only, so the console code page does not matter.
param([int]$Port=8790,[string]$Root='.')
$T=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript';'.json'='application/json';'.webp'='image/webp';'.png'='image/png';'.jpg'='image/jpeg';'.svg'='image/svg+xml';'.webmanifest'='application/manifest+json'}
$Root=(Resolve-Path -LiteralPath $Root).ProviderPath.TrimEnd('\','/')
$s=$null
for($i=0;$i -lt 20 -and $s -eq $null;$i++){$l=New-Object System.Net.HttpListener;$l.Prefixes.Add("http://localhost:$($Port+$i)/");try{$l.Start();$s=$l;$Port=$Port+$i}catch{}}
if($s -eq $null){Write-Host 'No free port.';exit 1}
Write-Host "http://localhost:$Port/"
Start-Process "http://localhost:$Port/"
while($s.IsListening){
  $c=$s.GetContext();$r=$c.Response
  try{
    $p=[Uri]::UnescapeDataString($c.Request.Url.AbsolutePath);if($p.EndsWith('/')){$p+='index.html'}
    $f=[IO.Path]::GetFullPath($Root+$p)
    if($f.StartsWith($Root+[IO.Path]::DirectorySeparatorChar) -and [IO.File]::Exists($f)){
      $t=$T[[IO.Path]::GetExtension($f).ToLower()];if(-not $t){$t='application/octet-stream'}
      $r.ContentType=$t;$r.Headers.Add('Cache-Control','no-cache');$i=[IO.File]::OpenRead($f)
      try{$r.ContentLength64=$i.Length;if($c.Request.HttpMethod -ne 'HEAD'){$i.CopyTo($r.OutputStream,262144)}}finally{$i.Close()}
    }else{$r.StatusCode=404}
  }catch{}finally{try{$r.Close()}catch{}}
}
