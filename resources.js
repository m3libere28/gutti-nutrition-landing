const search = document.querySelector('#topic-search');
const results = document.querySelector('#results');
const entries = [...document.querySelectorAll('.guide-card')];

function filter() {
    const query = search.value.toLowerCase().trim();
    let matches = 0;
    for (const entry of entries) {
        entry.hidden = !entry.textContent.toLowerCase().replace(/\s+/g, ' ').includes(query);
        if (!entry.hidden) matches++;
    }
    results.textContent = !query ? '' : matches ? `${matches} result${matches === 1 ? '' : 's'}` :
        'No matching resources. Try another topic or clear the search.';
}
search.addEventListener('input', filter);
window.addEventListener('pageshow', filter);
