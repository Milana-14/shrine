const ALLOWED_ARTISTS = ['pool scum', 'aiden', 'my chemical romance'];
let poolMusicData = [];

function formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

function togglePlay(btn) {
    const row = btn.closest('.punk-track-row');
    const audio = row.querySelector('audio');
    const slider = row.querySelector('.punk-slider');
    const timeDisplay = row.querySelector('.punk-time');
    const albumCard = btn.closest('.punk-album-card');
    const disk = albumCard ? albumCard.querySelector('.punk-disk') : null;

    if (!audio.getAttribute('src') && audio.getAttribute('data-src')) {
        audio.setAttribute('src', audio.getAttribute('data-src'));
        audio.load();
    }

    document.querySelectorAll('audio').forEach(a => {
        if (a !== audio) {
            a.pause();
            a.currentTime = 0;
            const otherRow = a.closest('.punk-track-row');
            if (otherRow) {
                const otherBtn = otherRow.querySelector('.punk-play-btn');
                if (otherBtn) otherBtn.textContent = '▶';
                const otherTime = otherRow.querySelector('.punk-time');
                if (otherTime && a.duration) {
                    otherTime.textContent = `00:00 / ${formatTime(a.duration)}`;
                }
            }
        }
    });

    document.querySelectorAll('.punk-disk').forEach(d => d.classList.remove('spinning'));

    if (audio.paused) {
        audio.play();
        btn.textContent = '❚❚';
        if (disk) disk.classList.add('spinning');
    } else {
        audio.pause();
        btn.textContent = '▶';
        if (disk) disk.classList.remove('spinning');
    }

    audio.onloadedmetadata = () => {
        timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    };

    audio.ontimeupdate = () => {
        if (audio.duration) {
            const progress = (audio.currentTime / audio.duration) * 100;
            slider.value = progress;
            timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
        }
    };

    audio.onended = () => {
        btn.textContent = '▶';
        slider.value = 0;
        if (audio.duration) {
            timeDisplay.textContent = `00:00 / ${formatTime(audio.duration)}`;
        }
        if (disk) disk.classList.remove('spinning');
    };
}

function seekAudio(slider) {
    const row = slider.closest('.punk-track-row');
    const audio = row.querySelector('audio');
    const timeDisplay = row.querySelector('.punk-time');

    if (!audio.getAttribute('src') && audio.getAttribute('data-src')) {
        audio.setAttribute('src', audio.getAttribute('data-src'));
        audio.load();
    }

    if (audio.duration) {
        const seekTime = (slider.value / 100) * audio.duration;
        audio.currentTime = seekTime;
        timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    }
}

function filterAllowedArtists(data) {
    return (data || []).filter(artistObj => {
        const name = String(artistObj.artist || '').trim().toLowerCase();
        return ALLOWED_ARTISTS.includes(name);
    });
}

function renderPoolMusic() {
    const container = document.getElementById('music-container');
    if (!container) return;

    container.innerHTML = '';

    if (!poolMusicData.length) {
        container.innerHTML = '<p class="punk-empty">// NO TRACKS FOR POOL SCUM / AIDEN / MCR FOUND //</p>';
        return;
    }

    poolMusicData.forEach(artistObj => {
        const artistBlock = document.createElement('div');
        artistBlock.className = 'punk-artist-block';
        artistBlock.innerHTML = `<h2 class="punk-artist-title">/// ${artistObj.artist} ///</h2>`;

        (artistObj.albums || []).forEach(album => {
            const albumCard = document.createElement('div');
            albumCard.className = 'punk-album-card';

            const sortedTracks = [...(album.tracks || [])].sort((a, b) => {
                const numA = parseInt(a.title, 10) || 0;
                const numB = parseInt(b.title, 10) || 0;
                return numA - numB;
            });

            const tracksHtml = sortedTracks.map(track => `
                <div class="punk-track-row">
                    <span class="punk-track-title" title="${track.title}">${track.title}</span>
                    <div class="punk-player-wrapper">
                        <audio data-src="${track.file}" preload="none"></audio>
                        <button class="punk-play-btn" type="button" onclick="togglePlay(this)">▶</button>
                        <div class="punk-controls-box">
                            <input type="range" class="punk-slider" value="0" max="100" step="0.1" oninput="seekAudio(this)" onchange="seekAudio(this)">
                            <span class="punk-time">00:00 / --:--</span>
                        </div>
                    </div>
                </div>
            `).join('');

            const cleanAlbumTitle = String(album.title || '').replace(/\s*\(\d{4}\)|\s*\b\d{4}\b/g, '').trim();
            const albumYearText = album.year ? `[${album.year}]` : '';
            const randomAngle = Math.floor(Math.random() * 360);

            albumCard.innerHTML = `
                <div class="punk-art-box">
                    <img src="images/rolling_disk.png" alt="disk" class="punk-disk" style="--start-angle: ${randomAngle}deg;">
                    <img src="${album.cover}" alt="${cleanAlbumTitle}" class="punk-cover">
                </div>
                <div class="punk-album-body">
                    <h3 class="punk-album-title">${cleanAlbumTitle} <span class="punk-album-year">${albumYearText}</span></h3>
                    <div class="punk-tracks-list">
                        ${tracksHtml}
                    </div>
                </div>
            `;

            const disk = albumCard.querySelector('.punk-disk');
            const audios = albumCard.querySelectorAll('audio');

            audios.forEach(audio => {
                audio.addEventListener('play', () => {
                    document.querySelectorAll('audio').forEach(otherAudio => {
                        if (otherAudio !== audio) otherAudio.pause();
                    });
                    if (disk) disk.classList.add('spinning');
                });

                audio.addEventListener('pause', () => {
                    const anyPlaying = Array.from(audios).some(a => !a.paused);
                    if (!anyPlaying && disk) {
                        disk.classList.remove('spinning');
                    }
                });
            });

            artistBlock.appendChild(albumCard);
        });

        container.appendChild(artistBlock);
    });
}

fetch('music-data.json')
    .then(response => response.json())
    .then(data => {
        poolMusicData = filterAllowedArtists(data);
        renderPoolMusic();
    })
    .catch(err => {
        console.error('Error loading music-data.json:', err);
        const container = document.getElementById('music-container');
        if (container) {
            container.innerHTML = '<p class="punk-empty">FAILED TO LOAD MUSIC-DATA.JSON</p>';
        }
    });