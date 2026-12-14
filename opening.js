// A short musical logo. Audio is created only on a deliberate sound request.
function playChime() {
    const context = new AudioContext();
    const bus = context.createGain();
    bus.gain.value = .19;
    bus.connect(context.destination);
    const start = context.currentTime;
    function note(beat, pitch, volume, duration, glide = 1) {
        const at = start + beat;
        const voice = context.createOscillator();
        const amp = context.createGain();
        voice.frequency.setValueAtTime(pitch * glide, at);
        voice.frequency.exponentialRampToValueAtTime(pitch, at + .07);
        amp.gain.setValueAtTime(0, at);
        amp.gain.linearRampToValueAtTime(volume, at + .009);
        amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
        voice.connect(amp).connect(bus);
        voice.start(at);
        voice.stop(at + duration);
    }
    [392,494,587,659,784,988].forEach((pitch,i) => {
        note(.21 + .085*i, pitch, .86, .46, .71);
        note(.21 + .085*i, pitch*2, .14, .26);
    });
    for (const pitch of [196,294,392,494,587]) note(.87,pitch,.48,1.3,.96);
    [587,784,988].forEach((pitch,i) => {
        note(1.34+.23*i,pitch,.7,.9);
        note(1.34+.23*i,pitch/4,.7,.65);
    });
    [196,294,392,494,587,784,1175,1568].forEach((pitch,i) => note(2.15+i*.046,pitch,.36,1.85));
    return () => {
        bus.gain.setTargetAtTime(0, context.currentTime, .02);
        setTimeout(() => context.close(), 120);
    };
}

export function initOpening() {
    const template = document.getElementById('opening-art');
    if (!template || !window.HTMLDialogElement?.prototype.showModal) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const replay = document.querySelector('.replay-opening');
    const intro = template.content.querySelector('dialog');
    const skip = intro.querySelector('.opening-skip');
    const audio = intro.querySelector('.opening-audio');
    const key = 'guttie-opening-v1';
    let muted = true;
    let stopChime;
    let timer;
    let remaining;
    let started;
    let returnFocus;
    let request = 0;
    const root = document.documentElement;
    const images = Array.from(intro.querySelectorAll('img'));
    const decorations = images.filter(img => img.closest('.harvest'));
    const logo = images.filter(img => !decorations.includes(img));

    // Defer all the illustrations when a visitor has already seen the opening.
    for (const img of images) img.loading = 'lazy';
    document.body.append(intro);
    replay.hidden = false;
    audio.hidden = !window.AudioContext;

    function silence() {
        stopChime?.();
        stopChime = null;
        muted = true;
        audio.classList.remove('sound-on');
        audio.querySelector('span').textContent = 'Sound off';
        audio.setAttribute('aria-label', 'Sound off. Replay intro with sound');
    }

    function finish() {
        request++;
        clearTimeout(timer);
        silence();
        root.classList.remove('opening-pending', 'intro-active');
        intro.classList.remove('leaving');
        if (intro.open) intro.close();
        if (returnFocus) replay.focus({preventScroll:true});
    }

    function exit() {
        if (!intro.open || intro.classList.contains('leaving')) return;
        if (reduced.matches) return finish();
        clearTimeout(timer);
        intro.classList.add('leaving');
        timer = setTimeout(finish, 460);
    }

    function runTimeline(duration = 4300) {
        clearTimeout(timer);
        remaining = duration;
        started = performance.now();
        timer = setTimeout(exit, duration);
    }

    // Time spent with the screen locked or another app in front isn't viewing time.
    document.addEventListener('visibilitychange', () => {
        if (!intro.open || intro.classList.contains('leaving')) return;
        const animations = intro.getAnimations({subtree:true});
        if (document.hidden) {
            clearTimeout(timer);
            remaining = Math.max(0, remaining - (performance.now() - started));
            for (const animation of animations) {
                if (animation.playState === 'running') animation.pause();
            }
            silence();
        } else {
            for (const animation of animations) {
                if (animation.playState === 'paused') animation.play();
            }
            runTimeline(remaining);
        }
    });

    async function start(manual) {
        // Decode the selected picture sources together before starting the CSS timeline.
        // If the head timeout has already revealed the page, never cover it again.
        const current = ++request;
        // Automatic launches already have a first-paint timeout in the head.
        const deadline = manual && setTimeout(() => {
            if (request === current) finish();
        }, 4200);
        try {
            for (const img of images) {
                img.fetchPriority = 'high';
                img.loading = 'eager';
            }
            // Give the fruit a short grace period. A late decoration should neither
            // cancel the wordmark nor pop into the middle of its animation.
            const ready = new Set();
            const harvest = Promise.allSettled(decorations.map(async img => {
                await img.decode();
                ready.add(img);
            }));
            await Promise.all(logo.map(img => img.decode()));
            await Promise.race([harvest, new Promise(resolve => setTimeout(resolve, 180))]);
            if (document.hidden && !manual) {
                await new Promise(resolve => document.addEventListener('visibilitychange', resolve, {once:true}));
            }
            if (request !== current || (!manual && !root.classList.contains('opening-pending'))) return;
            if (document.hidden || document.querySelector('dialog[open]')) return;
            for (const img of decorations) img.hidden = !ready.has(img);
            returnFocus = manual;
            root.classList.remove('opening-pending');
            intro.showModal();
            root.classList.add('intro-active');
        } catch {
            // A missing image or unsupported dialog must not block the homepage.
            return;
        } finally {
            clearTimeout(deadline);
            if (request === current) root.classList.remove('opening-pending');
        }
        try { sessionStorage.setItem(key, 'seen'); } catch { /* Optional. */ }
        runTimeline();
    }
    audio.addEventListener('click', () => {
        if (!muted) return silence();
        if (intro.classList.contains('leaving')) return;
        stopChime = playChime();
        muted = false;
        audio.classList.add('sound-on');
        audio.querySelector('span').textContent = 'Sound on';
        audio.setAttribute('aria-label', 'Sound on. Mute intro');
        for (const animation of intro.getAnimations({subtree:true})) animation.currentTime = 0;
        runTimeline();
    });
    skip.addEventListener('click', finish);
    intro.addEventListener('cancel', event => { event.preventDefault(); finish(); });
    intro.addEventListener('wheel', event => {
        if (!event.ctrlKey && Math.abs(event.deltaY) > 2) finish();
    }, {passive:true});
    intro.addEventListener('touchmove', finish, {passive:true});
    intro.addEventListener('keydown', event => {
        if (['ArrowDown', 'PageDown'].includes(event.key)) finish();
    });
    window.addEventListener('pagehide', finish);
    reduced.addEventListener('change', () => { if (intro.open) finish(); });
    replay.addEventListener('click', () => start(true));
    function launch() {
        if (root.classList.contains('opening-pending')) start(false);
    }
    if (document.hidden) document.addEventListener('visibilitychange', launch, {once:true});
    else launch();
}
