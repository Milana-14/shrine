let globalMusicData = [];
let currentView = 'detailed';
let selectedMovement = 'all';
let selectedGenre = 'all';

const MOVEMENTS_ORDER = [
    'Rock',
    'Punk',
    'Metal',
    'Emo / Gothic',
    'Electronic',
    'Pop',
    'Alternative / Experimental',
    'Other'
];

const GENRE_TO_MOVEMENTS = {
    // Rock
    'rock': ['Rock'],
    'alternative rock': ['Rock'],
    'hard rock': ['Rock'],
    'indie rock': ['Rock'],
    'art rock': ['Rock', 'Alternative / Experimental'],
    'noise rock': ['Rock', 'Alternative / Experimental'],
    'garage rock': ['Rock'],
    'glam rock': ['Rock'],
    'stoner rock': ['Rock'],
    'britpop': ['Rock', 'Pop'],
    'post-britpop': ['Rock', 'Pop'],
    'folk rock': ['Rock'],
    'grunge': ['Rock', 'Alternative / Experimental'],
    'russian rock': ['Rock'],
    'j-rock': ['Rock'],
    'shoegaze': ['Rock', 'Alternative / Experimental'],

    // Punk
    'punk rock': ['Punk'],
    'post-punk': ['Punk'],
    'post-hardcore': ['Punk'],
    'pop punk': ['Punk'],
    'screamo': ['Punk', 'Emo / Gothic'],
    'horror punk': ['Punk', 'Emo / Gothic'],
    'hardcore': ['Punk'],
    'hardcore punk': ['Punk'],
    'electronicore': ['Punk', 'Electronic'],

    // Metal
    'metalcore': ['Metal', 'Punk'],
    'melodic metalcore': ['Metal', 'Punk'],
    'nu-metal': ['Metal'],
    'alternative metal': ['Metal'],
    'heavy metal': ['Metal'],
    'groove metal': ['Metal'],
    'doom metal': ['Metal'],
    'post-metal': ['Metal', 'Alternative / Experimental'],
    'progressive metal': ['Metal', 'Alternative / Experimental'],
    'gothic metal': ['Metal', 'Emo / Gothic'],
    'melodic death metal': ['Metal'],
    'rap metal': ['Metal'],

    // Emo / Gothic
    'emo': ['Emo / Gothic', 'Punk'],
    'love metal': ['Emo / Gothic'],
    'gothic rock': ['Emo / Gothic'],

    // Electronic
    'electronic': ['Electronic'],
    'electronic rock': ['Electronic', 'Rock'],
    'dubstep': ['Electronic'],
    'drum and bass': ['Electronic'],
    'synth-pop': ['Electronic', 'Pop'],
    'uk garage': ['Electronic'],
    'jersey club': ['Electronic'],
    'ambient': ['Electronic'],

    // Pop
    'pop': ['Pop'],
    'pop rock': ['Pop', 'Rock'],
    'indie pop': ['Pop'],
    'dream pop': ['Pop'],
    'bedroom pop': ['Pop'],
    'psychedelic pop': ['Pop', 'Alternative / Experimental'],
    'power pop': ['Pop'],
    'jangle pop': ['Pop'],
    'k-pop': ['Pop'],

    // Alternative / Experimental
    'neo-psychedelia': ['Alternative / Experimental'],
    'experimental rock': ['Alternative / Experimental', 'Rock'],
    'progressive rock': ['Alternative / Experimental', 'Rock'],
    'space rock': ['Alternative / Experimental', 'Rock'],
    'symphonic rock': ['Alternative / Experimental', 'Rock'],
    'minimalism': ['Alternative / Experimental'],

    // Other
    'soul': ['Other'],
    'r&b': ['Other'],
    'blues': ['Other'],
    'funk': ['Other'],
    'new wave': ['Other'],
    'video game music': ['Other'],
    'other': ['Other']
};

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function renderArtistHeader(artistObj, side = 'right') {
    const safeName = escapeHtml(artistObj.artist);
    const hasComment = Boolean(artistObj.comment && artistObj.comment.trim());
    const sideClass = side === 'left' ? 'bubble-left' : 'bubble-right';

    const bubbleHtml = hasComment
        ? `<aside class="artist-side-bubble ${sideClass}" aria-label="Комментарий Милы">
               <div class="artist-bubble-author">♡ Mila:</div>
               <div class="artist-bubble-text">${escapeHtml(artistObj.comment)}</div>
           </aside>`
        : '';

    return `
        <h2 style="color: #ff4d9d;">★ ${safeName}</h2>
        ${bubbleHtml}
    `;
}

function adjustSideBubbles() {
    const bubbles = Array.from(document.querySelectorAll('.artist-side-bubble'));

    if (window.innerWidth <= 1360) {
        bubbles.forEach(b => {
            b.style.top = '';
        });
        return;
    }

    let lastRightBottom = -Infinity;
    let lastLeftBottom = -Infinity;

    bubbles.forEach(bubble => {
        bubble.style.top = '4px';
        const isLeft = bubble.classList.contains('bubble-left');
        const rect = bubble.getBoundingClientRect();
        const prevBottom = isLeft ? lastLeftBottom : lastRightBottom;
        const overlap = prevBottom + 12 - rect.top;

        if (overlap > 0) {
            bubble.style.top = `${4 + overlap}px`;
        }

        const finalBottom = bubble.getBoundingClientRect().bottom;
        if (isLeft) {
            lastLeftBottom = finalBottom;
        } else {
            lastRightBottom = finalBottom;
        }
    });
}

window.addEventListener('resize', adjustSideBubbles);

function getAlbumMovements(album) {
    const movements = new Set();
    const genres = (album.genres || ['other']).map(g => String(g).trim().toLowerCase());

    genres.forEach(genre => {
        const mapped = GENRE_TO_MOVEMENTS[genre];
        if (mapped && mapped.length > 0) {
            mapped.forEach(m => movements.add(m));
        } else {
            movements.add('Other');
        }
    });

    return Array.from(movements);
}

function getAllMovements(data) {
    const present = new Set();
    data.forEach(artistObj => {
        (artistObj.albums || []).forEach(album => {
            getAlbumMovements(album).forEach(m => present.add(m));
        });
    });

    const ordered = MOVEMENTS_ORDER.filter(m => present.has(m));
    const extra = Array.from(present).filter(m => !MOVEMENTS_ORDER.includes(m)).sort();
    return ['all', ...ordered, ...extra];
}

function getAllGenres(data) {
    const set = new Set();
    data.forEach(artistObj => {
        (artistObj.albums || []).forEach(album => {
            const albumGenres = (album.genres || ['other']).map(g => String(g).trim().toLowerCase());
            const albumMovements = getAlbumMovements(album);

            if (selectedMovement !== 'all' && !albumMovements.includes(selectedMovement)) {
                return;
            }

            albumGenres.forEach(g => {
                if (selectedMovement === 'all') {
                    set.add(g);
                } else {
                    const mapped = GENRE_TO_MOVEMENTS[g] || ['Other'];
                    if (mapped.includes(selectedMovement)) {
                        set.add(g);
                    }
                }
            });
        });
    });
    return ['all', ...Array.from(set).sort()];
}

function renderMovementButtons() {
    const wrap = document.getElementById('movement-buttons');
    if (!wrap) return;
    wrap.innerHTML = '';

    const movements = getAllMovements(globalMusicData);
    movements.forEach(movement => {
        const btn = document.createElement('button');
        btn.className = 'retro-btn' + (selectedMovement === movement ? ' active' : '');
        btn.textContent = movement === 'all' ? '[ All ]' : `[ ${movement} ]`;
        btn.onclick = () => {
            selectedMovement = movement;
            const availableGenres = getAllGenres(globalMusicData);
            if (!availableGenres.includes(selectedGenre)) {
                selectedGenre = 'all';
            }
            renderMovementButtons();
            renderGenreButtons();
            renderMusicData();
        };
        wrap.appendChild(btn);
    });
}

function renderGenreButtons() {
    const wrap = document.getElementById('genre-buttons');
    if (!wrap) return;
    wrap.innerHTML = '';

    const genres = getAllGenres(globalMusicData);
    genres.forEach(genre => {
        const btn = document.createElement('button');
        btn.className = 'retro-btn' + (selectedGenre === genre ? ' active' : '');
        btn.textContent = genre === 'all' ? '[ All ]' : `[ ${genre} ]`;
        btn.onclick = () => {
            selectedGenre = genre;
            renderGenreButtons();
            renderMusicData();
        };
        wrap.appendChild(btn);
    });
}

function getFilteredAlbums(artistObj) {
    return (artistObj.albums || []).filter(album => {
        const albumGenres = (album.genres || ['other']).map(g => String(g).trim().toLowerCase());
        const albumMovements = getAlbumMovements(album);

        const matchesMovement = selectedMovement === 'all' || albumMovements.includes(selectedMovement);
        const matchesGenre = selectedGenre === 'all' || albumGenres.includes(selectedGenre);

        return matchesMovement && matchesGenre;
    });
}

function switchView(view) {
    currentView = view;

    document.getElementById('btn-detailed').classList.toggle('active', view === 'detailed');
    document.getElementById('btn-shelf').classList.toggle('active', view === 'shelf');

    renderMusicData();
}

fetch('music-data.json')
    .then(response => response.json())
    .then(data => {
        globalMusicData = data;
        renderMovementButtons();
        renderGenreButtons();
        renderMusicData();
    })
    .catch(error => {
        console.error('Music loading error:', error);
        document.getElementById('music-container').innerHTML = '<p style="color: red;">Failed to load the music database :(</p>';
    });

function renderMusicData() {
    const container = document.getElementById('music-container');
    container.innerHTML = '';
    let visibleArtistIndex = 0;

    if (currentView === 'detailed') {
        globalMusicData.forEach(artistObj => {
            const filteredAlbums = getFilteredAlbums(artistObj);
            if (filteredAlbums.length === 0) return;

            const side = visibleArtistIndex % 2 === 0 ? 'right' : 'left';
            visibleArtistIndex++;

            let artistSection = document.createElement('div');
            artistSection.className = 'box';
            artistSection.innerHTML = renderArtistHeader(artistObj, side);

            filteredAlbums.forEach(album => {
                let albumDiv = document.createElement('div');
                albumDiv.className = 'album-card';

                let sortedTracks = album.tracks.sort((a, b) => {
                    let numA = parseInt(a.title) || 0;
                    let numB = parseInt(b.title) || 0;
                    return numA - numB;
                });

                let tracksHtml = sortedTracks.map(track => `
                        <div class="track-row">
                            <span class="track-title" title="${track.title}">${track.title}</span>
                            <div class="custom-player-wrapper">
                                <audio data-src="${track.file}" preload="none"></audio>
                                <button class="retro-play-btn" onclick="togglePlay(this)">▶</button>
                                <div class="player-controls-box">
                                    <input type="range" class="retro-slider" value="0" max="100" step="0.1" oninput="seekAudio(this)" onchange="seekAudio(this)">
                                    <span class="retro-time">00:00 / --:--</span>
                                </div>
                            </div>
                        </div>
                    `).join('');

                let cleanAlbumTitle = album.title.replace(/\s*\(\d{4}\)|\s*\b\d{4}\b/g, '').trim();
                let albumYearText = album.year ? `(${album.year})` : '';
                let randomAngle = Math.floor(Math.random() * 360);

                albumDiv.innerHTML = `
                        <div class="album-art-container">
                            <img src="images/rolling_disk.png" alt="rolling_disk" class="rolling-disk" style="--start-angle: ${randomAngle}deg;">
                            <img src="${album.cover}" alt="${cleanAlbumTitle}" class="album-cover">
                        </div>
                        <div class="album-info">
                            <h3 class="album-title">${cleanAlbumTitle} <span class="album-year">${albumYearText}</span></h3>
                            <div class="tracks-container">
                                ${tracksHtml}
                            </div>
                        </div>
                    `;

                const disk = albumDiv.querySelector('.rolling-disk');
                const audios = albumDiv.querySelectorAll('audio');

                audios.forEach(audio => {
                    audio.addEventListener('play', () => {
                        document.querySelectorAll('audio').forEach(otherAudio => {
                            if (otherAudio !== audio) otherAudio.pause();
                        });
                        disk.classList.add('spinning');
                    });

                    audio.addEventListener('pause', () => {
                        let isAnyPlaying = Array.from(audios).some(a => !a.paused);
                        if (!isAnyPlaying) {
                            disk.classList.remove('spinning');
                        }
                    });
                });

                artistSection.appendChild(albumDiv);
            });

            container.appendChild(artistSection);
        });

    } else {
        globalMusicData.forEach(artistObj => {
            const filteredAlbums = getFilteredAlbums(artistObj);
            if (filteredAlbums.length === 0) return;

            const side = visibleArtistIndex % 2 === 0 ? 'right' : 'left';
            visibleArtistIndex++;

            let artistSection = document.createElement('div');
            artistSection.className = 'box';
            artistSection.innerHTML = renderArtistHeader(artistObj, side);

            let shelfContainer = document.createElement('div');
            shelfContainer.className = 'shelf-container';

            filteredAlbums.forEach(album => {
                let cleanAlbumTitle = album.title.replace(/\s*\(\d{4}\)|\s*\b\d{4}\b/g, '').trim();
                let albumYearText = album.year ? `(${album.year})` : '';

                let albumCard = document.createElement('div');
                albumCard.className = 'shelf-album-card';
                albumCard.innerHTML = `
                        <img src="${album.cover}" alt="${cleanAlbumTitle}">
                        <p class="shelf-album-title" title="${cleanAlbumTitle}">${cleanAlbumTitle}</p>
                        <span class="shelf-album-year">${albumYearText}</span>
                    `;
                shelfContainer.appendChild(albumCard);
            });

            artistSection.appendChild(shelfContainer);
            container.appendChild(artistSection);
        });
    }

    adjustSideBubbles();
}