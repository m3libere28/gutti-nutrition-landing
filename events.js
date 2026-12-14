// Store a date for the calendar and explicit instants for the event and checkout cutoff.
export const events = [{
    id: 'aligned-reset-2026',
    archived: true,
    title: 'The Aligned Reset Workshop',
    date: '2026-02-15',
    time: '1:00 PM – 4:00 PM ET',
    endsAt: '2026-02-15T16:00:00-05:00',
    closesAt: '2026-02-15T00:00:00-05:00',
    location: 'Virtual',
    type: 'Workshop',
    description: 'A grounded 3-hour virtual workshop to pause, recalibrate, and step into 2026 with clarity, intention, and support.',
    ctaLabel: 'View details',
    ctaUrl: 'workshops.html',
    checkout: 'https://buy.stripe.com/dRm9AV7Sd6h88o66ph9oc00',
}];

export function upcomingEvents(items, now = Date.now()) {
    return items.filter(event => !event.archived && Date.parse(event.endsAt) > now)
        .sort((a, b) => a.date.localeCompare(b.date) || Date.parse(a.endsAt) - Date.parse(b.endsAt));
}

export function registrationOpen(event, now = Date.now()) {
    return !event.archived && Boolean(event.checkout) && now < Date.parse(event.closesAt) && now < Date.parse(event.endsAt);
}
