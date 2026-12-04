$musicRoot = Join-Path (Get-Location) "music"
$ffmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue

if (-not $ffmpegCmd) {
    Write-Error "ffmpeg not found."
    exit 1
}

$covers = Get-ChildItem -Path $musicRoot -Recurse -File | Where-Object {
    $_.Extension -in @(".png", ".jpg", ".jpeg", ".webp") -and ($_.Name -notlike "*.tmp300.*")
}

$total = $covers.Count
$i = 0
$resizedCount = 0
$skippedCount = 0
$savedBytes = [long]0

foreach ($img in $covers) {
    $i++
    $oldSize = $img.Length
    $tempFile = "$($img.FullName).tmp300$($img.Extension)"

    if (Test-Path $tempFile) { Remove-Item $tempFile -Force }

    $vf = "scale=300:300:force_original_aspect_ratio=increase,crop=300:300"

    if ($img.Extension -eq ".png") {
        & $ffmpegCmd.Source -y -v error -i $img.FullName -vf $vf -frames:v 1 $tempFile
    } elseif ($img.Extension -eq ".webp") {
        & $ffmpegCmd.Source -y -v error -i $img.FullName -vf $vf -q:v 85 $tempFile
    } else {
        & $ffmpegCmd.Source -y -v error -i $img.FullName -vf $vf -q:v 3 $tempFile
    }

    if ((Test-Path $tempFile) -and ((Get-Item $tempFile).Length -gt 0)) {
        $newSize = (Get-Item $tempFile).Length
        Move-Item -Path $tempFile -Destination $img.FullName -Force
        $diff = $oldSize - $newSize
        $savedBytes += $diff
        $resizedCount++
        $diffMB = [math]::Round($diff / 1MB, 2)
        Write-Host "[$i/$total] 300x300 ($diffMB MB): $($img.FullName)" -ForegroundColor Green
    } else {
        if (Test-Path $tempFile) { Remove-Item $tempFile -Force }
        $skippedCount++
        Write-Warning "[$i/$total] Failed: $($img.FullName)"
    }
}

$savedMB = [math]::Round($savedBytes / 1MB, 2)
Write-Host ""
Write-Host "=== DONE ===" -ForegroundColor Cyan
Write-Host "Resized: $resizedCount | Skipped/Errors: $skippedCount"
Write-Host "Size delta: $savedMB MB"