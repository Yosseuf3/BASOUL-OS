$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$phasePath = $PSScriptRoot
$zipPath = Join-Path $phasePath 'BASOUL_PHASE_2R_ACCOUNTING_RECOVERY.zip'
$temporaryZip = 'E:\Codex\Temp\basoul-p2r-validated-package.zip'
if ((Test-Path -LiteralPath $zipPath) -or (Test-Path -LiteralPath $temporaryZip)) { throw 'Refusing to overwrite existing package' }
[System.IO.Compression.ZipFile]::CreateFromDirectory($phasePath, $temporaryZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
$archive = [System.IO.Compression.ZipFile]::OpenRead($temporaryZip)
try {
  $expected = @{}
  foreach ($line in Get-Content -LiteralPath (Join-Path $phasePath 'SHA256SUMS.txt')) {
    if ($line -notmatch '^([a-f0-9]{64})  (.+)$') { throw 'Malformed checksum entry' }
    $expected[$Matches[2]] = $Matches[1]
  }
  $fileEntries = @($archive.Entries | Where-Object { $_.Name -ne '' })
  if ($fileEntries.Count -ne ($expected.Count + 1)) { throw 'Unexpected ZIP file entry count' }
  $verified = 0
  foreach ($entry in $archive.Entries) {
    if ($entry.Name -eq '') { continue }
    $entryPath = $entry.FullName.Replace('\', '/')
    if ($entryPath -eq 'SHA256SUMS.txt') { continue }
    if (-not $expected.ContainsKey($entryPath)) { throw "Unexpected ZIP path $entryPath" }
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $stream = $entry.Open()
    try { $actual = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
    finally { $stream.Dispose(); $sha.Dispose() }
    if ($actual -ne $expected[$entryPath]) { throw "ZIP checksum mismatch $entryPath" }
    $verified++
  }
} finally { $archive.Dispose() }
Move-Item -LiteralPath $temporaryZip -Destination $zipPath
$zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
[System.IO.File]::WriteAllText("$zipPath.sha256", "$zipHash  BASOUL_PHASE_2R_ACCOUNTING_RECOVERY.zip`n")
[PSCustomObject]@{ Status='VERIFIED'; Zip=$zipPath; VerifiedEntries=$verified; SHA256=$zipHash; Bytes=(Get-Item -LiteralPath $zipPath).Length } | ConvertTo-Json
