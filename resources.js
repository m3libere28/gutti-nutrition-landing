const search = document.querySelector('#topic-search');
const topics = document.querySelector('#topics');
const results = document.querySelector('#results');
const clear = document.querySelector('#clear-guides');
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const entries = [...document.querySelectorAll('.guide-card')].map(card => ({
    card,
    text: normalize(card.textContent + ' ' + card.dataset.keywords),
}));

function filter() {
    const topic = topics.querySelector('[aria-pressed=true]').dataset.filter;
    const words = normalize(search.value).split(' ');
    let matches = 0;
    for (const {card, text} of entries) {
        card.hidden = (topic !== 'all' && !card.dataset.topic.split(' ').includes(topic)) ||
            !words.every(word => text.includes(word));
        if (!card.hidden) matches++;
    }
    clear.hidden = topic === 'all' && !search.value;
    results.textContent = matches ? matches + (matches === 1 ? ' guide' : ' guides') :
        'No guides match. Try a different topic or clear the filters.';
}

function selectTopic(button) {
    for (const item of topics.children) item.setAttribute('aria-pressed', String(item === button));
    filter();
}

topics.hidden = false;
search.closest('label').hidden = false;
search.addEventListener('input', filter);
topics.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) selectTopic(button);
});
clear.addEventListener('click', () => {
    search.value = '';
    selectTopic(topics.firstElementChild);
    search.focus();
});
window.addEventListener('pageshow', filter);
filter();
