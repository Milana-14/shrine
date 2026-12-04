$musicRoot = Join-Path (Get-Location) "music"
$genresPath = Join-Path (Get-Location) "album-genres.json"
$notesPath  = Join-Path (Get-Location) "artist-notes.json"

# Сопоставление локальных папок CDN и их ссылок
$cdnRoots = @(
    @{ LocalDir = "D:\Desktop\shrine-audio-1"; BaseUrl = "https://shrine-audio-1.milanaulejfan.workers.dev" },
    @{ LocalDir = "D:\Desktop\shrine-audio-2"; BaseUrl = "https://shrine-audio-2.milanaulejfan.workers.dev" },
    @{ LocalDir = "D:\Desktop\shrine-audio-3"; BaseUrl = "https://shrine-audio-3.milanaulejfan.workers.dev" }
)

function Normalize-Key([string]$str) {
    $s = $str.ToLower()
    $s = $s -replace "['\u2019\u0060\u00B4]", ""
    $s = $s -replace "[:\-\u2013\u2014_.,!?()\[\]&]", " "
    $s = $s -replace "\s+", " "
    return $s.Trim()
}

function Encode-UrlPath([string]$relPath) {
    $parts = $relPath -split '/'
    $encoded = $parts | ForEach-Object { [System.Uri]::EscapeDataString($_) }
    return ($encoded -join '/')
}

$albumGenres = @{}
$normGenres = @{}
if (Test-Path $genresPath) {
    $rawG = Get-Content $genresPath -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($prop in $rawG.PSObject.Properties) {
        $albumGenres[$prop.Name] = @($prop.Value)
        $normGenres[(Normalize-Key $prop.Name)] = @($prop.Value)
    }
}

$artistNotes = @{}
$normNotes = @{}
if (Test-Path $notesPath) {
    $rawN = Get-Content $notesPath -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($prop in $rawN.PSObject.Properties) {
        $artistNotes[$prop.Name] = $prop.Value
        $normNotes[(Normalize-Key $prop.Name)] = $prop.Value
    }
}

$musicList = @()
$artists = Get-ChildItem -Path $musicRoot -Directory | Sort-Object Name

foreach ($artistDir in $artists) {
    $artistName = $artistDir.Name
    $noteObj = if ($artistNotes.ContainsKey($artistName)) { $artistNotes[$artistName] }
               elseif ($normNotes.ContainsKey((Normalize-Key $artistName))) { $normNotes[(Normalize-Key $artistName)] }
               else { $null }

    $artistImage = $null
    if ($noteObj -and $noteObj.image -and $noteObj.image.Trim()) {
        $artistImage = $noteObj.image.Trim()
    } else {
        foreach ($imgName in @("artist.jpg","artist.jpeg","artist.png","artist.gif","artist.webp")) {
            $cand = Join-Path $artistDir.FullName $imgName
            if (Test-Path $cand) {
                $artistImage = "music/$artistName/$imgName"
                break
            }
        }
    }

    $artistComment = if ($noteObj -and $noteObj.comment) { $noteObj.comment.Trim() } else { "" }
    if (-not $artistComment) {
        $noteTxt = Join-Path $artistDir.FullName "note.txt"
        if (Test-Path $noteTxt) {
            $artistComment = (Get-Content $noteTxt -Raw -Encoding UTF8).Trim()
        }
    }

    $albumsList = @()
    $albumDirs = Get-ChildItem -Path $artistDir.FullName -Directory | Sort-Object Name

    foreach ($albumDir in $albumDirs) {
        $albumName = $albumDir.Name
        $mp3Files = Get-ChildItem -Path $albumDir.FullName -Filter "*.mp3" -File | Sort-Object Name
        if ($mp3Files.Count -eq 0) { continue }

        $tracksList = @()
        foreach ($mp3 in $mp3Files) {
            $baseTitle = [System.IO.Path]::GetFileNameWithoutExtension($mp3.Name) -replace '_', ' '
            $relTrack = "$artistName/$albumName/$($mp3.Name)"

            $fileUrl = "music/$relTrack"
            foreach ($cdn in $cdnRoots) {
                $checkPath = Join-Path $cdn.LocalDir ($relTrack -replace '/', '\')
                if (Test-Path $checkPath) {
                    $fileUrl = "$($cdn.BaseUrl)/$(Encode-UrlPath $relTrack)"
                    break
                }
            }

            $tracksList += [ordered]@{
                title = $baseTitle
                file  = $fileUrl
            }
        }

        $coverPath = "music/default.png"
        foreach ($cov in @("cover.jpg","cover.png","folder.jpg","folder.png")) {
            if (Test-Path (Join-Path $albumDir.FullName $cov)) {
                $coverPath = "music/$artistName/$albumName/$cov"
                break
            }
        }

        $genres = @("other")
        $genreTxt = Join-Path $albumDir.FullName "genre.txt"
        $regKey = "$artistName/$albumName"
        $matchedG = if ($albumGenres.ContainsKey($regKey)) { $albumGenres[$regKey] }
                    elseif ($normGenres.ContainsKey((Normalize-Key $regKey))) { $normGenres[(Normalize-Key $regKey)] }
                    else { $null }

        if (Test-Path $genreTxt) {
            $rawTxt = (Get-Content $genreTxt -Raw -Encoding UTF8).Trim()
            if ($rawTxt) {
                $genres = @($rawTxt -split ',' | ForEach-Object { $_.Trim().ToLower() } | Where-Object { $_ })
            }
        } elseif ($matchedG) {
            $normList = @($matchedG | ForEach-Object { $_.ToString().Trim().ToLower() } | Where-Object { $_ })
            if ($normList.Count -gt 0) { $genres = $normList }
        }

        $yearVal = $null
        if ($albumName -match '\b(19|20)\d{2}\b') {
            $yearVal = [int]$Matches[0]
        }

        $albumsList += [ordered]@{
            title  = $albumName
            year   = $yearVal
            genres = $genres
            cover  = $coverPath
            tracks = $tracksList
        }
    }

    if ($albumsList.Count -gt 0) {
        $musicList += [ordered]@{
            artist  = $artistName
            image   = $artistImage
            comment = $artistComment
            albums  = $albumsList
        }
    }
}

$jsonOut = $musicList | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText((Join-Path (Get-Location) "music-data.json"), $jsonOut + "`n", (New-Object System.Text.UTF8Encoding($false)))
Write-Host "music-data.json updated! Artists: $($musicList.Count)" -ForegroundColor Green