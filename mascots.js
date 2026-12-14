import { connectTitle, setupEffects } from './gestures.js';

// Loop only during deliberate interaction. Keep the still as the initial source.
export function initMascots() {
    const images = document.querySelectorAll('img[data-motion]');
    const control = document.querySelector('#motion-switch');
    if (!images.length || !control) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const key = 'guttie-animation';
    let disabled = false;
    try { disabled = localStorage.getItem(key) === 'off'; } catch { /* Optional preference. */ }
    const allowed = () => !disabled && !reduced.matches && !navigator.connection?.saveData;
    let enabled = allowed();
    const stops = [];
    connectTitle();
    const sound = setupEffects();
    document.querySelector('.gel')?.addEventListener('pointerenter', () => {
        if (enabled) sound('jelly');
    });

    function stopAll() {
        for (const stop of stops) stop();
    }

    for (const img of images) {
        const still = img.getAttribute('src');
        const parent = img.closest('a,button');
        const hover = img.closest('.tile,.topic,.next-story,button') || img;
        let timer;
        let lastPointer;
        let failed = false;

        function stop() {
            clearTimeout(timer);
            if (img.getAttribute('src') !== still) img.setAttribute('src', still);
        }
        stops.push(stop);

        function play() {
            if (!enabled || document.hidden || failed) return;
            clearTimeout(timer);
            const preview = img.closest('.tile,.mini-scene,.next-story,.meet-guttie,.opening-mark');
            const compact = img.closest('.portrait') && (matchMedia('(max-width: 500px)').matches ||
                ['slow-2g', '2g', '3g'].includes(navigator.connection?.effectiveType));
            const small = (preview && img.clientWidth <= 300) || compact;
            const url = 'assets/motion/' + img.dataset.motion + (small ? '-small' : '') + '.webp';
            if (img.getAttribute('src') !== url) {
                img.setAttribute('src', url);
                if (!img.closest('#opening')) sound(img.dataset.motion);
            }
        }

        // Touchscreens can hold a portrait. Never consume a link or film tap.
        hover.addEventListener('pointerenter', event => {
            if (event.pointerType !== 'touch') play();
        });
        hover.addEventListener('pointerdown', event => {
            lastPointer = event.pointerType;
            if (event.pointerType === 'touch') play();
        });
        hover.addEventListener('pointerleave', stop);
        hover.addEventListener('pointercancel', stop);
        hover.addEventListener('pointerup', event => {
            if (event.pointerType === 'touch') stop();
        });

        if (parent) {
            parent.addEventListener('focus', () => {
                if (parent.matches(':focus-visible')) play();
            });
            parent.addEventListener('blur', stop);
            parent.addEventListener('click', stop);
        } else if (!img.closest('[aria-hidden="true"]')) {
            // A standalone illustration is also a short, keyboard-operated preview.
            const description = img.alt || img.dataset.motion;
            img.setAttribute('role', 'button');
            img.setAttribute('aria-label', 'Animate Guttie · ' + description);
            img.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!event.repeat) img.click();
                }
            });
            img.addEventListener('click', event => {
                // WebKit can label the click following a touch as a mouse click.
                if (event.pointerType === 'mouse' && lastPointer !== 'touch') return;
                play();
                timer = setTimeout(stop, 3200);
            });
            img.addEventListener('blur', stop);
        }
        img.addEventListener('error', () => {
            if (img.getAttribute('src') === still) return;
            failed = true;
            stop();
        });
    }

    function sync() {
        const label = enabled ? 'Disable Guttie hover animations' : 'Enable Guttie hover animations';
        control.title = label;
        control.setAttribute('aria-label', label);
        control.classList.toggle('paused', !enabled);
        document.body.classList.toggle('motion-off', !enabled);
        for (const img of images) {
            if (img.getAttribute('role') !== 'button') continue;
            img.tabIndex = enabled ? 0 : -1;
            img.setAttribute('aria-disabled', String(!enabled));
        }
        if (!enabled) stopAll();
    }
    control.addEventListener('click', () => {
        enabled = !enabled;
        disabled = !enabled;
        try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Page only. */ }
        sync();
    });
    reduced.addEventListener('change', () => {
        enabled = allowed();
        sync();
    });
    window.addEventListener('blur', stopAll);
    document.addEventListener('visibilitychange', stopAll);
    document.addEventListener('close', stopAll, true);
    sync();
    control.hidden = false;
}
