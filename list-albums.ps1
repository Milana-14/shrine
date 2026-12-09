$jsonPath = Join-Path $PSScriptRoot "music-data.json"

$artists = Get-Content -Path $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json

$lines = foreach ($entry in $artists) {
    $artistName = if ($entry.artist) { $entry.artist } else { "Unknown" }
    "$artistName`:"

    foreach ($album in $entry.albums) {
        $title = if ($album.title) { $album.title } else { "Untitled" }
        $year  = $album.year

        if ($year -and ($title -notmatch [regex]::Escape([string]$year))) {
            "  - $title ($year)"
        }
        else {
            "  - $title"
        }
    }
}

$output = $lines -join [Environment]::NewLine

$output