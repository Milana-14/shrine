function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function renderArtistHeader(artistObj) {
    const safeName = escapeHtml(artistObj.artist);
    const hasImage = Boolean(artistObj.image);
    const hasComment = Boolean(artistObj.comment && artistObj.comment.trim());

    const imageHtml = hasImage
        ? `<img src="${escapeHtml(artistObj.image)}" alt="${safeName}" class="artist-avatar">`
        : '';

    const commentHtml = hasComment
        ? `<blockquote class="artist-comment"><span class="artist-comment-label">♡ Mila:</span> ${escapeHtml(artistObj.comment)}</blockquote>`
        : '';

    if (!imageHtml && !commentHtml) {
        return `<h2 style="color: #ff4d9d;">★ ${safeName}</h2>`;
    }

    return `
        <div class="artist-header">
            ${imageHtml}
            <div class="artist-meta">
                <h2 style="color: #ff4d9d; margin: 0;">★ ${safeName}</h2>
                ${commentHtml}
            </div>
        </div>
    `;
}