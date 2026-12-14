// The still and the transparent loop share the same first frame and dimensions.
export function initMascots() {
    const images = document.querySelectorAll('img[data-motion]');
    const control = document.querySelector('#motion-switch');
    if (!images.length || !control || !('IntersectionObserver' in window)) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const key = 'guttie-animation';
    const visible = new Set();
    const stills = new Map();
    const failed = new Set();
    let choice;
    try {
        choice = localStorage.getItem(key);
    } catch { /* Storage can be unavailable in private browsing. */ }

    function defaultMotion() {
        return !reduced.matches && !navigator.connection?.saveData;
    }
    let playing = choice === 'off' ? false : defaultMotion();

    function update(img) {
        const active = playing && !document.hidden && visible.has(img) && !failed.has(img);
        const size = img.closest('.tile, .meet-guttie') && img.clientWidth <= 300 ? '-small' : '';
        const url = active ? 'assets/motion/' + img.dataset.motion + size + '.webp' : stills.get(img);
        if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    }

    function sync() {
        const label = playing ? 'Pause Guttie animations' : 'Play Guttie animations';
        control.title = label;
        control.setAttribute('aria-label', label);
        control.classList.toggle('paused', !playing);
        images.forEach(update);
    }

    const observer = new IntersectionObserver(entries => {
        for (const {target, isIntersecting} of entries) {
            if (isIntersecting) visible.add(target);
            else visible.delete(target);
            update(target);
        }
    });
    for (const img of images) {
        stills.set(img, img.getAttribute('src'));
        img.addEventListener('error', () => {
            if (img.getAttribute('src') === stills.get(img)) return;
            failed.add(img);
            update(img);
        });
        observer.observe(img);
    }
    control.addEventListener('click', () => {
        playing = !playing;
        choice = playing ? 'on' : 'off';
        try { localStorage.setItem(key, choice); } catch { /* Page-only setting. */ }
        sync();
    });
    reduced.addEventListener('change', () => {
        playing = choice !== 'off' && defaultMotion();
        sync();
    });
    document.addEventListener('visibilitychange', sync);
    sync();
    control.hidden = false;
}
