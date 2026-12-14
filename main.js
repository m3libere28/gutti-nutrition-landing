import { events as EVENTS, upcomingEvents, registrationOpen } from './events.js';
import { initMascots } from './mascots.js';
import { initOpening } from './opening.js';

// main.js - Global Logic (Mobile Menu, Modals)
document.addEventListener('DOMContentLoaded', () => {
    initOpening();
    initMascots();

    const PRACTICE_BETTER_BOOKINGS_URL = 'https://guttienutrition.practicebetter.io/#/693701654a4220bc75135fe0/bookings?step=services';

    const registration = document.querySelector('[data-workshop]');
    if (registration) {
        const workshop = EVENTS.find(event => event.id === registration.dataset.workshop);
        if (workshop && registrationOpen(workshop)) {
            const checkout = document.createElement('a');
            checkout.className = 'action';
            checkout.href = workshop.checkout;
            checkout.textContent = 'Register & Pay';
            checkout.target = '_blank';
            checkout.rel = 'noopener noreferrer';
            registration.replaceChildren(checkout);
        }
    }

    const initEventsAndWorkshops = () => {
        const calendarRoot = document.getElementById('events-calendar');
        const monthLabel = document.getElementById('events-month');
        const prevBtn = document.getElementById('events-prev');
        const nextBtn = document.getElementById('events-next');
        const listRoot = document.getElementById('events-list');
        const selectedRoot = document.getElementById('events-selected');

        if (!calendarRoot || !monthLabel || !prevBtn || !nextBtn || !listRoot || !selectedRoot) return;

        const calendar = calendarRoot.closest('details');
        calendar.hidden = false;
        const pad2 = (n) => String(n).padStart(2, '0');
        const toKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        const parseLocalDate = (dateStr) => {
            const [y, m, d] = dateStr.split('-').map((x) => Number(x));
            return new Date(y, m - 1, d);
        };

        const byDateKey = EVENTS.reduce((acc, ev) => {
            if (!acc[ev.date]) acc[ev.date] = [];
            acc[ev.date].push(ev);
            return acc;
        }, {});

        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December',
        ];

        let currentMonth = new Date();
        currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        let selectedDateKey = null;

        const renderSelected = (dateKey) => {
            selectedDateKey = dateKey;
            const items = byDateKey[dateKey] || [];
            const displayDate = parseLocalDate(dateKey);

            selectedRoot.innerHTML = '';

            const header = document.createElement('div');
            header.className = 'events-selected-header';
            header.textContent = `Selected: ${monthNames[displayDate.getMonth()]} ${displayDate.getDate()}, ${displayDate.getFullYear()}`;
            selectedRoot.appendChild(header);

            if (items.length === 0) {
                const empty = document.createElement('div');
                empty.className = 'events-empty';
                empty.textContent = 'No events scheduled for this day.';
                selectedRoot.appendChild(empty);
                return;
            }

            const stack = document.createElement('div');
            stack.className = 'events-selected-stack';
            items.forEach((ev) => {
                stack.appendChild(renderEventCard(ev, true));
            });
            selectedRoot.appendChild(stack);
        };

        const renderEventCard = (ev, compact = false) => {
            const card = document.createElement('div');
            card.className = compact ? 'events-item compact' : 'events-item';

            const top = document.createElement('div');
            top.className = 'events-item-top';

            const tag = document.createElement('div');
            tag.className = 'events-tag';
            tag.textContent = ev.type || 'Event';

            const date = parseLocalDate(ev.date);
            const meta = document.createElement('div');
            meta.className = 'events-meta';
            meta.textContent = `${monthNames[date.getMonth()].slice(0, 3)} ${date.getDate()} • ${ev.time || 'TBA'} • ${ev.location || 'TBA'}`;

            top.appendChild(tag);
            top.appendChild(meta);

            const title = document.createElement('div');
            title.className = 'events-title';
            title.textContent = ev.title;

            const desc = document.createElement('div');
            desc.className = 'events-desc';
            desc.textContent = ev.description || '';

            const actions = document.createElement('div');
            actions.className = 'events-actions';

            const cta = document.createElement('a');
            cta.className = 'btn btn-primary btn-liquid';
            cta.href = ev.ctaUrl || PRACTICE_BETTER_BOOKINGS_URL;
            cta.target = '_blank';
            cta.rel = 'noopener noreferrer';
            cta.textContent = ev.ctaLabel || 'Learn more';

            const viewDay = document.createElement('button');
            viewDay.type = 'button';
            viewDay.className = 'btn btn-secondary btn-liquid';
            viewDay.textContent = 'View day';
            viewDay.addEventListener('click', () => {
                const d = parseLocalDate(ev.date);
                currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
                renderSelected(ev.date);
                renderCalendar();
                calendar.open = true;
                calendarRoot.querySelector('.selected').focus();
            });

            actions.appendChild(cta);
            actions.appendChild(viewDay);

            card.appendChild(top);
            card.appendChild(title);
            if (ev.description) card.appendChild(desc);
            if (compact) {
                cta.textContent = 'View details';
                card.appendChild(cta);
            } else {
                card.appendChild(actions);
            }

            return card;
        };

        const upcoming = upcomingEvents(EVENTS);
        const renderUpcoming = () => {
            listRoot.innerHTML = '';

            if (upcoming.length === 0) {
                const empty = document.createElement('div');
                empty.className = 'events-empty';
                empty.textContent = 'No new dates are scheduled yet.';
                listRoot.appendChild(empty);
                return;
            }

            upcoming.forEach((ev) => {
                listRoot.appendChild(renderEventCard(ev));
            });
        };

        const renderCalendar = () => {
            calendarRoot.innerHTML = '';
            monthLabel.textContent = `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;

            const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const startDow = firstDay.getDay();
            const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();

            for (let i = 0; i < startDow; i += 1) {
                const pad = document.createElement('div');
                pad.className = 'events-day pad';
                calendarRoot.appendChild(pad);
            }

            for (let day = 1; day <= daysInMonth; day += 1) {
                const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                const key = toKey(d);
                const hasEvents = Boolean(byDateKey[key] && byDateKey[key].length);

                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'events-day';
                if (hasEvents) cell.classList.add('has-events');
                if (key === selectedDateKey) cell.classList.add('selected');

                const date = `${day} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
                cell.setAttribute('aria-label', `${date}, ${hasEvents ? 'view events' : 'no events'}`);
                if (key === toKey(new Date())) cell.setAttribute('aria-current', 'date');
                cell.innerHTML = `<span class="events-day-num">${day}</span>${hasEvents ? '<span class="events-dot" aria-hidden="true"></span>' : ''}`;

                cell.setAttribute('aria-pressed', String(key === selectedDateKey));
                cell.tabIndex = key === selectedDateKey || (!selectedDateKey && day === 1) ? 0 : -1;
                cell.addEventListener('keydown', event => {
                    const offset = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 }[event.key];
                    if (!offset) return;
                    event.preventDefault();
                    const target = new Date(d.getFullYear(), d.getMonth(), day + offset);
                    if (target.getMonth() !== d.getMonth()) changeMonth(Math.sign(offset));
                    calendarRoot.querySelector('button[tabindex="0"]').tabIndex = -1;
                    const next = calendarRoot.querySelectorAll('button')[target.getDate() - 1];
                    next.tabIndex = 0;
                    next.focus();
                });
                cell.addEventListener('click', () => {
                    calendarRoot.querySelector('button[tabindex="0"]').tabIndex = -1;
                    cell.tabIndex = 0;
                    calendarRoot.querySelector('.selected')?.setAttribute('aria-pressed', 'false');
                    calendarRoot.querySelector('.selected')?.classList.remove('selected');
                    renderSelected(key);
                    cell.classList.add('selected');
                    cell.setAttribute('aria-pressed', 'true');
                });

                calendarRoot.appendChild(cell);
            }
        };

        const changeMonth = delta => {
            currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
            selectedRoot.replaceChildren();
            selectedDateKey = null;
            renderCalendar();
        };

        prevBtn.addEventListener('click', () => changeMonth(-1));
        nextBtn.addEventListener('click', () => changeMonth(1));

        renderUpcoming();

        const nextEvent = upcoming[0];
        if (nextEvent && byDateKey[nextEvent.date]) {
            // Promote the next session as soon as the schedule has live dates.
            const actions = document.querySelector('.intro .actions');
            const [guides, workshops] = actions.children;
            actions.prepend(workshops);
            workshops.classList.add('action');
            guides.classList.remove('action');
            calendar.open = true;
            const archive = document.querySelector('.archive-feature');
            archive.textContent = 'Past workshop · The Aligned Reset →';
            archive.className = 'archive-link';
            listRoot.after(archive);
            renderSelected(nextEvent.date);
            const d = parseLocalDate(nextEvent.date);
            currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
        }
        renderCalendar();
    };
    initEventsAndWorkshops();

    const services = document.querySelector('details.dropdown');
    if (services) {
        services.addEventListener('focusout', event => {
            if (event.relatedTarget && !services.contains(event.relatedTarget)) services.open = false;
        });
        document.addEventListener('click', event => {
            if (!services.contains(event.target)) services.open = false;
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && services.open) {
                services.open = false;
                services.querySelector('summary').focus();
            }
        });
    }

    const toggle = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (toggle && menu) {
        toggle.setAttribute('aria-controls', menu.id);
        const setOpen = open => {
            toggle.setAttribute('aria-expanded', String(open));
            menu.inert = !open;
            menu.classList.toggle('open', open);
            toggle.classList.toggle('open', open);
            document.body.classList.toggle('menu-open', open);
        };
        setOpen(false);
        toggle.addEventListener('click', () => {
            setOpen(menu.inert);
            if (!menu.inert) menu.querySelector('a').focus();
        });
        menu.addEventListener('click', event => {
            if (event.target.closest('a')) setOpen(false);
        });
        document.addEventListener('keydown', event => {
            if (!menu.inert && event.key === 'Escape') {
                setOpen(false);
                toggle.focus();
            }
        });
        document.addEventListener('focusin', event => {
            if (!menu.inert && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
        });
        window.addEventListener('resize', () => {
            if (!menu.inert && !toggle.offsetWidth) setOpen(false);
        });
    }

    const welcome = document.querySelector('#welcome');
    if (welcome) {
        const film = welcome.querySelector('video');
        for (const button of document.querySelectorAll('[data-show-film]')) {
            button.addEventListener('click', () => {
                welcome.showModal();
                welcome.scrollTop = 0;
                film.play().catch(() => { /* Keep native controls available. */ });
            });
        }
        welcome.addEventListener('close', () => {
            film.pause();
            film.currentTime = 0;
            welcome.querySelector('details')?.removeAttribute('open');
        });
    }

    document.querySelectorAll('[data-policy]').forEach(button => {
        button.addEventListener('click', () => {
            const dialog = document.getElementById(button.dataset.policy + '-modal');
            dialog.showModal();
            dialog.scrollTop = 0;
        });
    });
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', event => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
        });
    });
});
