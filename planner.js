const week = document.querySelector('#week');
const total = week.querySelector('output');
const empty = total.textContent;
function showTotal() {
    const days = new FormData(week).getAll('day');
    const minutes = Number(document.querySelector('#minutes').value);
    total.textContent = days.length
        ? `${days.length * minutes} minutes planned · ${days.join(', ')}`
        : empty;
}
week.addEventListener('change', showTotal);
week.addEventListener('reset', () => { total.textContent = empty; });
window.addEventListener('pageshow', showTotal);
