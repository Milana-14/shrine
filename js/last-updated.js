const username = 'Milana-14';
const repo = 'shrine';

fetch(`https://api.github.com/repos/${username}/${repo}/commits?per_page=1`)
    .then(response => response.json())
    .then(data => {
        if (data && data.length > 0) {
            const commitDate = new Date(data[0].commit.committer.date);

            const day = String(commitDate.getDate()).padStart(2, '0');
            const month = String(commitDate.getMonth() + 1).padStart(2, '0');
            const year = commitDate.getFullYear();

            document.getElementById('last-updated').textContent = `${day}.${month}.${year}`;
        } else {
            document.getElementById('last-updated').textContent = '01.12.2026';
        }
    })
    .catch(error => {
        console.error('Error loading data from GitHub:', error);
        document.getElementById('last-updated').textContent = '01.12.2026';
    });