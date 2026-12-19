param(
  [int]$Port = 4173,
  [string]$Root = $PSScriptRoot
)

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".zip"  = "application/zip"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
}

$fullRoot = [System.IO.Path]::GetFullPath($Root)
$zipPath = [System.IO.Path]::GetFullPath((Join-Path (Split-Path $fullRoot -Parent) "visual-second-brain.zip"))

$endpoint = [System.Net.IPEndPoint]::new([System.Net.IPAddress]::Loopback, $Port)
$listener = [System.Net.Sockets.TcpListener]::new($endpoint)
$listener.Start()
Write-Output "Serving Visual Second Brain at http://localhost:$Port/ (Download: http://localhost:$Port/download)"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
      while ($true) {
        $hdr = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($hdr)) { break }
      }

      $parts = $requestLine.Split(" ")
      $rawPath = if ($parts.Length -ge 2) { $parts[1].Split("?")[0] } else { "/" }
      $rel = [Uri]::UnescapeDataString($rawPath.TrimStart("/"))

      if ($rel -eq "download" -or $rel -eq "visual-second-brain.zip") {
        if (Test-Path $zipPath) {
          $body = [System.IO.File]::ReadAllBytes($zipPath)
          $headers = "HTTP/1.1 200 OK`r`nContent-Type: application/zip`r`nContent-Disposition: attachment; filename=`"atlas-visual-second-brain.zip`"`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        } else {
          $body = [System.Text.Encoding]::UTF8.GetBytes("Zip package not found")
          $headers = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        }
      } else {
        if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
        $filePath = [System.IO.Path]::GetFullPath((Join-Path $fullRoot ($rel -replace "/", "\")))

        if ($filePath.StartsWith($fullRoot) -and (Test-Path $filePath) -and -not (Get-Item $filePath).PSIsContainer) {
          $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
          $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
          $body = [System.IO.File]::ReadAllBytes($filePath)
          $headers = "HTTP/1.1 200 OK`r`nContent-Type: $ct`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        } else {
          $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
          $headers = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        }
      }

      $hBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
      $stream.Write($hBytes, 0, $hBytes.Length)
      $stream.Write($body, 0, $body.Length)
      $stream.Flush()
    } catch {
      # Ignore client-side aborted connections so the server stays running
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
