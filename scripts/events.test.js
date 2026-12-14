import test from 'node:test';
import assert from 'node:assert/strict';
import { events, upcomingEvents, registrationOpen } from '../events.js';

const sample = {
    date: '2026-03-16',
    closesAt: '2026-03-16T13:00:00-04:00',
    endsAt: '2026-03-16T14:00:00-04:00',
    checkout: 'https://example.org/reserve'
};
const cutoff = Date.parse('2026-03-16T17:00:00Z');

test('An archived event stays closed even with a wrong device clock', () => {
    const past = events.find(item => item.id === 'aligned-reset-2026');
    assert.equal(registrationOpen(past, 0), false);
    assert.deepEqual(upcomingEvents([past], 0), []);
});

test('Registration ends at the earlier of checkout cutoff or event end', () => {
    assert.equal(registrationOpen(sample, cutoff - 1), true);
    assert.equal(registrationOpen(sample, cutoff), false);
    assert.equal(registrationOpen({ ...sample, closesAt: '2026-03-20T00:00:00Z' }, Date.parse(sample.endsAt)), false);
    for (const key of ['checkout', 'closesAt', 'endsAt']) {
        assert.equal(registrationOpen({ ...sample, [key]: '' }, cutoff - 1), false);
    }
});

test('The schedule is chronological and drops ended events', () => {
    const later = { ...sample, date: '2026-03-19', endsAt: '2026-03-19T13:00:00Z' };
    const list = [later, sample];
    assert.deepEqual(upcomingEvents(list, cutoff), [sample, later]);
    assert.deepEqual(upcomingEvents(list, Date.parse(sample.endsAt)), [later]);
    assert.equal(list[0], later);
});
