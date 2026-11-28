fetch('art-data.json')
    .then(response => response.json())
    .then(data => {
        const container = document.getElementById('art-container');
        container.innerHTML = '';

        data.forEach(art => {
            let cleanTitle = art.title.replace(/\s*\(\d{4}\)|\s*\b\d{4}\b/g, '').trim();
            let yearText = art.year ? `(${art.year})` : '';

            let card = document.createElement('div');
            card.className = 'art-card';
            card.innerHTML = `
                    <div class="art-image-wrapper">
                        <img src="${art.image}" alt="${cleanTitle}" class="art-image" onclick="openModal('${art.image}')">
                    </div>
                    <h3 class="art-title">${cleanTitle} <span class="art-year">${yearText}</span></h3>
                    <p class="art-desc">${art.materials || ''}</p>
                `;
            container.appendChild(card);
        });
    })
    .catch(error => {
        document.getElementById('art-container').innerHTML = `
                <div class="art-card">
                    <img src="art/sample.jpg" alt="Sample Portrait" class="art-image" onclick="openModal('art/sample.jpg')">
                    <h3 class="art-title">Some portrait</h3>
                    <p class="art-desc">Graphic pen</p>
                </div>
            `;
    });

function openModal(src) {
    const modal = document.getElementById('artModal');
    const modalImg = document.getElementById('modalImg');
    modal.style.display = 'flex';
    modalImg.src = src;
}

function closeModal() {
    document.getElementById('artModal').style.display = 'none';
}