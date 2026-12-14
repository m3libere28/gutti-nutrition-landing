const week = document.querySelector('#week');
const total = week.querySelector('output');
const empty = total.textContent;
const printButton = document.querySelector('#print-plan');
const rows = document.querySelector('#plan-days');
const daysOfWeek = [...week.querySelectorAll('[name=day]')];
printButton.addEventListener('click', () => {
    document.body.classList.add('print-plan');
    window.print();
});
window.addEventListener('afterprint', () => document.body.classList.remove('print-plan'));

function showTotal() {
    const days = new FormData(week).getAll('day');
    const minutes = Number(document.querySelector('#minutes').value);
    total.textContent = days.length
        ? `${days.length * minutes} minutes planned · ${days.join(', ')}`
        : empty;
    printButton.hidden = !days.length;
    document.querySelector('#plan-total').textContent = (days.length * minutes) + ' minutes planned';
    rows.replaceChildren();
    for (const {value, checked} of daysOfWeek) {
        const row = rows.insertRow();
        row.insertCell().textContent = value;
        row.insertCell().textContent = checked ? minutes : '';
        row.insertCell();
        row.insertCell();
    }
}
week.addEventListener('change', showTotal);
// The browser restores default values after dispatching the reset event.
week.addEventListener('reset', () => setTimeout(showTotal, 0));
window.addEventListener('pageshow', showTotal);
