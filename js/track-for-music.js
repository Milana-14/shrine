function formatTime(seconds) {
    if (isNaN(seconds)) return "00:00";
    let m = Math.floor(seconds / 60);
    let s = Math.floor(seconds % 60);
    return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

function togglePlay(btn) {
    const row = btn.closest('.track-row');
    const audio = row.querySelector('audio');
    const slider = row.querySelector('.retro-slider');
    const timeDisplay = row.querySelector('.retro-time');
    const albumCard = btn.closest('.album-card');
    const disk = albumCard ? albumCard.querySelector('.rolling-disk') : null;

    if (!audio.getAttribute('src') && audio.getAttribute('data-src')) {
        audio.setAttribute('src', audio.getAttribute('data-src'));
        audio.load();
    }

    document.querySelectorAll('audio').forEach(a => {
        if (a !== audio) {
            a.pause();
            a.currentTime = 0;
            let otherRow = a.closest('.track-row');
            if (otherRow) {
                let otherBtn = otherRow.querySelector('.retro-play-btn');
                if (otherBtn) otherBtn.textContent = '▶';
                let otherTime = otherRow.querySelector('.retro-time');
                if (otherTime && a.duration) {
                    otherTime.textContent = `00:00 / ${formatTime(a.duration)}`;
                }
            }
        }
    });

    document.querySelectorAll('.rolling-disk').forEach(d => d.classList.remove('spinning'));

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
            let progress = (audio.currentTime / audio.duration) * 100;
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
    const row = slider.closest('.track-row');
    const audio = row.querySelector('audio');
    const timeDisplay = row.querySelector('.retro-time');

    if (!audio.getAttribute('src') && audio.getAttribute('data-src')) {
        audio.setAttribute('src', audio.getAttribute('data-src'));
        audio.load();
    }

    if (audio.duration) {
        let seekTime = (slider.value / 100) * audio.duration;
        audio.currentTime = seekTime;
        timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    }
}