// Match the hand positions in the two Blender loops. The path is in heading-local pixels.
export function connectTitle() {
    const strand = document.querySelector('.strand');
    if (!strand) return;
    const heading = strand.closest('h1');
    const picture = document.querySelector('.portrait [data-motion]');
    const rope = picture.dataset.motion === 'jump';
    const path = strand.querySelector('path');
    let shape;
    let frame;
    let start;

    function draw(now) {
        const {x,y,width,size,stacked} = shape;
        const t = now ? (now - start) / 1000 : 0;
        const phase = t * Math.PI * 2 / (rope ? 26/24 : 3);
        const swing = Math.sin(phase);
        const flight = rope ? Math.max(0, 1 - ((t * 24/26 % 1 - .5) / .37)**2) : 0;
        const endY = y + size * (rope ? -.166 * flight : .023 * swing);
        const bend = 10 + swing * 5;
        let line = 'M 2 17';
        if (stacked) {
            // Run down the outer margin, clear of the text and buttons.
            const margin = shape.margin;
            line = 'M ' + width * .88 + ' 11 Q ' + width * .58 + ' 4 26 12' +
                ' C ' + margin + ' 15 ' + margin + ' 18 ' + margin + ' 54' +
                ' V ' + (shape.offset + 10) +
                ' Q ' + margin + ' ' + (endY + bend) + ' ' + x + ' ' + endY;
        } else {
            const loop = width * .78;
            line += ' C ' + width * .32 + ' ' + (3 - bend) + ' ' + width * .75 + ' 35 ' + loop + ' 11' +
                ' c 15 -22 -74 10 -12 12' +
                ' Q ' + (width - 10) + ' 17 ' + (width + 10) + ' 22' +
                ' C ' + (width + 38) + ' 24 ' + (width + .45 * (x - width)) + ' ' + (endY + bend) + ' ' + x + ' ' + endY;
        }
        path.setAttribute('d',line);
        if (now) frame = requestAnimationFrame(draw);
    }

    function measure() {
        const title = heading.getBoundingClientRect();
        const art = picture.getBoundingClientRect();
        shape = {
            width:title.width, size:art.width, stacked:art.top >= title.bottom,
            margin:7 - title.left, offset:art.top - title.bottom,
            x:art.left - title.left + art.width * (rope ? .119 : .243),
            y:art.top - title.bottom + art.height * (rope ? .59 : .57),
        };
        strand.setAttribute('viewBox','0 0 ' + title.width + ' 64');
        draw();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(heading);
    observer.observe(picture);
    measure();
    picture.addEventListener('load', () => {
        cancelAnimationFrame(frame);
        measure();
        if (picture.currentSrc.includes('/motion/')) {
            start = performance.now();
            frame = requestAnimationFrame(draw);
        }
    });
}

// Effects stay muted until requested. They are separate from film and intro sound.
export function setupEffects() {
    const controls = document.querySelectorAll('.effects');
    if (!window.AudioContext || !controls.length) return () => {};
    let context;
    let active = false;
    let last = -Infinity;
    function play(name) {
        if (!active || context.state !== 'running' || document.hidden) return;
        const t = context.currentTime;
        if (t - last < .2) return;
        last = t;
        // A short pitch bend for each action. No samples or network requests.
        const cues = {
            spaghetti: [[275,680,.2],[520,380,.09,.16]],
            jump: [[355,950,.08],[470,295,.1,.17]],
            hoops: [[230,96,.1],[200,100,.07,.19]],
            strength: [[144,296,.17]],
            singer: [[440,495,.11],[553,660,.15,.11]],
            jelly: [[240,630,.09],[610,315,.12,.08]],
            cradle: [[660,587,.22]],
        };
        for (const [from,to,length,delay=0] of cues[name] || [[390,830,.105],[580,785,.08,.105]]) {
            const osc = context.createOscillator();
            const volume = context.createGain();
            const when = t + delay;
            osc.frequency.setValueAtTime(from,when);
            osc.frequency.exponentialRampToValueAtTime(to,when + length);
            volume.gain.setValueAtTime(0,when);
            volume.gain.linearRampToValueAtTime(.07,when + .008);
            volume.gain.exponentialRampToValueAtTime(.0001,when + length);
            osc.connect(volume).connect(context.destination);
            osc.start(when);
            osc.stop(when + length + .01);
        }
    }
    for (const button of controls) {
        button.hidden = false;
        button.addEventListener('click', async () => {
            active = !active;
            try {
                context ??= new AudioContext();
                if (active) await context.resume();
                else await context.suspend();
            } catch {
                active = false;
                for (const item of controls) item.hidden = true;
                return;
            }
            for (const item of controls) {
                item.setAttribute('aria-pressed',String(active));
                item.querySelector('span').textContent = active ? 'On' : 'Off';
            }
            if (active) play('jelly');
        });
    }
    return play;
}
