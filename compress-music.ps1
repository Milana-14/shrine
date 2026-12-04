$musicRoot = Join-Path (Get-Location) "music"
$ffprobeCmd = Get-Command ffprobe -ErrorAction SilentlyContinue
$ffmpegCmd  = Get-Command ffmpeg -ErrorAction SilentlyContinue

if (-not $ffmpegCmd) {
    Write-Error "ffmpeg не найден."
    exit 1
}

$files = Get-ChildItem -Path $musicRoot -Recurse -Filter "*.mp3" -File
$total = $files.Count
$i = 0
$compressedCount = 0
$skippedCount = 0
$savedBytes = [long]0

foreach ($file in $files) {
    $i++
    $oldSize = $file.Length

    # Определяем битрейт файла (в bps)
    $bitrateBps = 0
    if ($ffprobeCmd) {
        $brRaw = & $ffprobeCmd.Source -v error -select_streams a:0 -show_entries stream=bit_rate -of default=noprint_wrappers=1:nokey=1 $file.FullName 2>$null
        if ($brRaw -and ($brRaw -match '^\d+$')) {
            $bitrateBps = [long]$brRaw
        }
    }

    # Пропускаем файлы с битрейтом <= 264 kbps (чтобы не раздувать слабые файлы)
    if ($bitrateBps -gt 0 -and $bitrateBps -le 264000) {
        $skippedCount++
        Write-Host "[$i/$total] Пропуск (<=256k): $($file.Name)" -ForegroundColor DarkGray
        continue
    }

    $tempFile = "$($file.FullName).tmp256.mp3"
    if (Test-Path $tempFile) { Remove-Item $tempFile -Force }

    # Перекодируем в 256 kbps с сохранением метаданных и обложек
    & $ffmpegCmd.Source -y -v error -i $file.FullName -c:a libmp3lame -b:a 256k -map_metadata 0 -id3v2_version 3 $tempFile

    if ((Test-Path $tempFile) -and ((Get-Item $tempFile).Length -gt 0)) {
        $newSize = (Get-Item $tempFile).Length
        if ($newSize -lt $oldSize) {
            Move-Item -Path $tempFile -Destination $file.FullName -Force
            $diff = $oldSize - $newSize
            $savedBytes += $diff
            $compressedCount++
            $savedMB = [math]::Round($diff / 1MB, 2)
            Write-Host "[$i/$total] Сжато (-$savedMB МБ): $($file.Name)" -ForegroundColor Green
        } else {
            Remove-Item $tempFile -Force
            $skippedCount++
            Write-Host "[$i/$total] Без уменьшения, оставлен оригинал: $($file.Name)" -ForegroundColor Yellow
        }
    } else {
        if (Test-Path $tempFile) { Remove-Item $tempFile -Force }
        $skippedCount++
        Write-Warning "[$i/$total] Ошибка при сжатии: $($file.FullName)"
    }
}

$totalSavedMB = [math]::Round($savedBytes / 1MB, 2)
$newMusicMB = [math]::Round(((Get-ChildItem $musicRoot -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB, 2)

Write-Host ""
Write-Host "=== ГОТОВО ===" -ForegroundColor Cyan
Write-Host "Сжато файлов: $compressedCount | Пропущено: $skippedCount"
Write-Host "Сэкономлено: $totalSavedMB МБ"
Write-Host "Новый размер папки music: $newMusicMB МБ"