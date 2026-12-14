import { connectTitle, setupEffects } from './gestures.js';

// Touch-first devices play inline loops in view. Pointer users control playback by hover.
export function initMascots() {
    const images = document.querySelectorAll('img[data-motion]');
    const control = document.querySelector('#motion-switch');
    if (!images.length || !control) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = matchMedia('(pointer: coarse), (hover: none) and (any-pointer: coarse)');
    const connection = navigator.connection;
    const automatic = () => touch.matches && 'IntersectionObserver' in window;
    const key = 'guttie-animation';
    let disabled = false;
    try { disabled = localStorage.getItem(key) === 'off'; } catch { /* Optional preference. */ }
    const allowed = () => !disabled && !reduced.matches && !navigator.connection?.saveData;
    let enabled = allowed();
    const actors = new Map();
    const visible = new Set();
    connectTitle();
    const sound = setupEffects();
    document.querySelector('.gel')?.addEventListener('pointerenter', () => {
        if (enabled) sound('jelly');
    });

    function stopAll() {
        for (const actor of actors.values()) actor.stop();
    }

    function updateVisible() {
        const dialog = document.querySelector('dialog[open]');
        const blocked = document.hidden || !enabled || document.body.classList.contains('menu-open') ||
            document.documentElement.classList.contains('opening-pending');
        for (const [img, actor] of actors) {
            if (!actor.intro && !automatic()) continue;
            if (blocked || !visible.has(img) || (actor.intro && !actor.intro.open) ||
                (dialog && !dialog.contains(img))) actor.stop();
            else actor.schedule();
        }
    }

    // Exclude the sticky navigation and avoid downloading loops during a quick scroll.
    const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting && entry.intersectionRatio >= .15) visible.add(entry.target);
            else visible.delete(entry.target);
        }
        updateVisible();
    }, { threshold: .15, rootMargin: '-68px 0px 0px' });

    for (const img of images) {
        const intro = img.closest('#opening');
        const still = img.getAttribute('src');
        const parent = img.closest('a,button');
        const hover = img.closest('.tile,.topic,.next-story,button') || img;
        let timer;
        let lastPointer;
        let failed = false;
        let paused = false;
        const description = img.alt || img.dataset.motion;

        function label() {
            if (img.getAttribute('role') !== 'button') return;
            const action = automatic() && !paused && enabled ? 'Pause' : 'Animate';
            img.setAttribute('aria-label', action + ' Guttie · ' + description);
        }

        function stop() {
            clearTimeout(timer);
            timer = null;
            if (img.getAttribute('src') !== still) img.setAttribute('src', still);
        }
        function schedule() {
            if (paused || failed || timer || img.getAttribute('src') !== still) return;
            timer = setTimeout(() => play(true), intro ? 0 : 140);
        }
        actors.set(img, { stop, schedule, label, intro });
        if (observer) observer.observe(img);

        function play(auto = false) {
            if (!enabled || document.hidden || failed) return;
            clearTimeout(timer);
            timer = null;
            const preview = img.closest('.tile,.mini-scene,.next-story,.meet-guttie,.opening-mark');
            const slow = ['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
            const compact = img.closest('.portrait') && (matchMedia('(max-width: 500px)').matches || slow);
            const small = (preview && img.clientWidth <= 300) || compact;
            const name = img.dataset.motion;
            let suffix = small ? '-small' : '';
            if (auto) {
                if (img.closest('.mini-scene')) suffix = '-thumb';
                else if (img.clientWidth <= 205 || name === 'emblem' || name === 'perch') suffix = '-touch';
                else if (img.clientWidth <= 355 || slow) suffix = '-small';
            }
            const url = 'assets/motion/' + name + suffix + '.webp';
            if (img.getAttribute('src') !== url) {
                img.setAttribute('src', url);
                if (!auto && !img.closest('#opening')) sound(name);
            }
        }

        img.addEventListener('error', () => {
            if (img.getAttribute('src') === still) return;
            failed = true;
            stop();
        });
        // The splash plays with the rest of the intro, even without a pointer.
        if (intro) continue;

        // A scroll gesture must not cancel an in-view loop or consume a link tap.
        function stopManual() {
            if (!automatic()) stop();
        }
        hover.addEventListener('pointerenter', event => {
            if (!automatic() && event.pointerType !== 'touch') play();
        });
        hover.addEventListener('pointerdown', event => {
            lastPointer = event.pointerType;
            if (!automatic() && event.pointerType === 'touch') play();
        });
        hover.addEventListener('pointerleave', stopManual);
        hover.addEventListener('pointercancel', stopManual);
        hover.addEventListener('pointerup', event => {
            if (event.pointerType === 'touch') stopManual();
        });

        if (parent) {
            parent.addEventListener('focus', () => {
                if (!automatic() && parent.matches(':focus-visible')) play();
            });
            parent.addEventListener('blur', stopManual);
            parent.addEventListener('click', stopManual);
        } else if (!img.closest('[aria-hidden="true"]')) {
            // A standalone illustration is also a short, keyboard-operated preview.
            img.setAttribute('role', 'button');
            img.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!event.repeat) img.click();
                }
            });
            img.addEventListener('click', event => {
                if (!enabled) return;
                if (automatic()) {
                    paused = !paused;
                    if (paused) stop();
                    else {
                        play(true);
                        sound(img.dataset.motion);
                    }
                    label();
                    return;
                }
                // WebKit can label the click following a touch as a mouse click.
                if (event.pointerType === 'mouse' && lastPointer !== 'touch') return;
                play();
                timer = setTimeout(stop, 3200);
            });
            img.addEventListener('blur', stopManual);
        }
    }

    function sync() {
        const mode = automatic() ? 'automatic' : 'hover';
        const label = (enabled ? 'Disable' : 'Enable') + ' Guttie ' + mode + ' animations';
        control.title = label;
        control.setAttribute('aria-label', label);
        control.classList.toggle('paused', !enabled);
        document.body.classList.toggle('motion-off', !enabled);
        for (const img of images) {
            if (img.getAttribute('role') !== 'button') continue;
            actors.get(img).label();
            img.tabIndex = enabled ? 0 : -1;
            img.setAttribute('aria-disabled', String(!enabled));
        }
        if (!enabled) stopAll();
        else updateVisible();
    }
    control.addEventListener('click', () => {
        enabled = !enabled;
        disabled = !enabled;
        try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Page only. */ }
        sync();
    });
    function preferencesChanged() {
        enabled = allowed();
        sync();
    }
    reduced.addEventListener('change', preferencesChanged);
    connection?.addEventListener?.('change', preferencesChanged);
    touch.addEventListener('change', () => {
        stopAll();
        sync();
    });
    const overlays = new MutationObserver(updateVisible);
    overlays.observe(document.documentElement, { attributes:true, attributeFilter:['class'] });
    overlays.observe(document.body, { attributes:true, attributeFilter:['class'] });
    for (const dialog of document.querySelectorAll('dialog')) {
        overlays.observe(dialog, { attributes:true, attributeFilter:['open'] });
    }
    window.addEventListener('blur', () => {
        if (!automatic() && !document.querySelector('#opening[open]')) stopAll();
    });
    window.addEventListener('pagehide', stopAll);
    window.addEventListener('pageshow', updateVisible);
    document.addEventListener('visibilitychange', () => document.hidden ? stopAll() : updateVisible());
    document.addEventListener('close', () => automatic() ? updateVisible() : stopAll(), true);
    sync();
    control.hidden = false;
}
