param(
  [int]$Port = 5173,
  [switch]$NoBrowser
)

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'www'))
$url = "http://localhost:$Port/"

$mimeTypes = @{
  '.html'        = 'text/html; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.js'          = 'application/javascript; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg'         = 'image/svg+xml'
  '.png'         = 'image/png'
  '.ico'         = 'image/x-icon'
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()

Write-Host "==========================================" -ForegroundColor Yellow
Write-Host "  Leoparle est lance sur $url" -ForegroundColor Green
Write-Host "  Appuyez sur Ctrl+C pour arreter." -ForegroundColor Gray
Write-Host "==========================================" -ForegroundColor Yellow

try {
  if (-not $NoBrowser) { Start-Process $url }
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }

      # Consommer le reste des en-tetes HTTP
      while (($line = $reader.ReadLine()) -and $line.Length -gt 0) {}

      $parts = $requestLine.Split(' ')
      $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
      $cleanPath = ($rawPath -split '\?')[0]
      $relPath = [Uri]::UnescapeDataString($cleanPath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = 'index.html' }

      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root ($relPath -replace '/', '\')))

      if ($fullPath.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path $fullPath -PathType Leaf)) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $ctype = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $body = [System.IO.File]::ReadAllBytes($fullPath)
        $header = "HTTP/1.1 200 OK`r`nContent-Type: $ctype`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        $header = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
      }

      $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
      $stream.Write($headerBytes, 0, $headerBytes.Length)
      $stream.Write($body, 0, $body.Length)
      $stream.Flush()
    } catch {
      # Ignore client disconnects
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
