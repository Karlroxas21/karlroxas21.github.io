const TAU = Math.PI * 2;
const POINTS = 170; // per strand
const STEP = 5; // points per stroked stretch
const TOP = 70; // px above the canvas the strands come in from
const SEED = 7; // the tangle is composed, not rolled: this one reads well at every width
const INTRO = 1.9; // seconds the strands take to come down the page
const REACH = 76; // px around the pointer that it stirs
const STIFF = 360; // a pushed strand swings back at about 3 Hz
const DRAG = 4.6; // and has settled within a second
const SOLVED = 0.78; // how calm the scroll has to make it before every visible strand is straight

const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b);
const smooth = (a: number, b: number, x: number) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};

interface Strand {
    /** Lane it comes home to. 0 is the thread. */
    k: number;
    /** Its shape: a slow wander that swaps it around its neighbours, then two turning ones that curl it into loops. */
    h: { f: number; ax: number; ay: number; p: number; q: number; w: number }[];
    x: Float32Array;
    y: Float32Array;
    /** How far the pointer has pushed each point, and how fast it is on its way back. */
    ux: Float32Array;
    uy: Float32Array;
    vx: Float32Array;
    vy: Float32Array;
}

/**
 * Draws the tangle into `canvas`, which fills its parent. The strands come in from above the page
 * knotted, and comb out into the page's column lines by the time they reach the parent's
 * `[data-thread-end]` element; the red one ends on it. Scrolling pulls the knot straight, and a mouse
 * stirs it. `lost` is the 404: nothing ever resolves. Returns its teardown.
 */
export function createKnot(canvas: HTMLCanvasElement, lost: boolean): () => void {
    const host = canvas.parentElement!;
    const end = host.querySelector<HTMLElement>('[data-thread-end]')!;
    const ctx = canvas.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let left = 0; // x of the thread's home lane
    let width = 0; // lane 0 to the last lane
    let nodeY = 0; // where the tangle has to be over by
    let lanes = 0;
    let strands: Strand[] = [];
    let ink = '';
    let thread = '';

    let t = 0; // the tangle's own clock: it only runs while something stirs it
    let energy = 0;
    let age = reduced ? INTRO : 0;
    let calm = lost ? -1.3 : 0;
    let ringing = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    const mouse = { x: 0, y: 0, at: 0 };

    const build = () => {
        let seed = SEED;
        const between = (a: number, b: number) =>
            a + (b - a) * ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
        strands = Array.from({ length: lanes + 1 }, (_, k) => ({
            k,
            h: [
                { f: between(0.6, 1.2), ax: between(0.9, 1.5), ay: between(0.2, 0.5) },
                { f: between(2.1, 3.4) * 1.35, ax: between(0.7, 1.15), ay: between(0.8, 1.25) },
                { f: between(4.4, 6.6) * 1.35, ax: between(0.3, 0.55), ay: between(0.4, 0.7) },
            ].map(h => ({ ...h, p: between(0, TAU), q: between(-0.5, 0.5), w: between(-1, 1) })),
            x: new Float32Array(POINTS),
            y: new Float32Array(POINTS),
            ux: new Float32Array(POINTS),
            uy: new Float32Array(POINTS),
            vx: new Float32Array(POINTS),
            vy: new Float32Array(POINTS),
        }));
    };

    const draw = () => {
        const lane = width / lanes;
        const reach = Math.min(lane * 1.05, 132) * 1.15; // sideways
        const curl = Math.min(nodeY * 0.16, 58) * 1.5; // and how far a strand doubles back on itself
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.lineJoin = 'round';

        for (const st of strands) {
            const red = st.k === 0;
            const home = left + st.k * lane;
            // The thread crosses the whole tangle before it comes home to the margin.
            const from = red ? left + width * 0.78 : home;
            for (let i = 0; i < POINTS; i++) {
                const s = i / (POINTS - 1);
                const loose = (1 - smooth(0.36, 0.82, s + calm * 0.95)) * (red ? 1.1 : 1);
                let x = 0;
                let y = 0;
                for (const h of st.h) {
                    const a = TAU * h.f * s + h.p + t * h.w;
                    x += h.ax * Math.sin(a);
                    y += h.ay * Math.cos(a + h.q);
                }
                const base = red ? from + (home - from) * smooth(0.1, 0.72, s + calm * 0.95) : home;
                st.x[i] = base + loose * reach * x + st.ux[i];
                st.y[i] = s * (nodeY + TOP) - TOP + loose * smooth(0, 0.1, s) * curl * y + st.uy[i];
            }
        }

        // Each stretch first cuts a gap in what is already there, then inks itself: where two strands
        // cross, one visibly passes over the other, as in a knot diagram.
        const stroke = (st: Strand) => {
            const red = st.k === 0;
            // They come down the page one after another on the way in; the thread arrives last.
            const grown = 1 - (1 - clamp((age - (st.k % 5) * 0.06) / (red ? INTRO : 1.2), 0, 1)) ** 3;
            const stop = Math.floor(grown * (POINTS - 1));
            for (let a = 0; a < stop; a += STEP) {
                const b = Math.min(a + STEP + 1, stop);
                // A curve through the midpoints, bent by the points between them: joined straight, a tight
                // loop shows its corners.
                ctx.beginPath();
                if (a) ctx.moveTo((st.x[a - 1] + st.x[a]) / 2, (st.y[a - 1] + st.y[a]) / 2);
                else ctx.moveTo(st.x[0], st.y[0]);
                for (let i = a; i < b; i++)
                    ctx.quadraticCurveTo(st.x[i], st.y[i], (st.x[i] + st.x[i + 1]) / 2, (st.y[i] + st.y[i + 1]) / 2);
                if (b === stop) ctx.lineTo(st.x[b], st.y[b]);
                ctx.globalCompositeOperation = 'destination-out';
                ctx.globalAlpha = 1;
                ctx.lineCap = 'butt';
                ctx.lineWidth = red ? 8 : 6;
                ctx.stroke();
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = red ? thread : ink;
                ctx.lineCap = 'round'; // laps back over the cut, so stretches join without a nick
                ctx.lineWidth = red ? 2 : 1;
                ctx.stroke();
            }
        };
        // Lost, the thread goes in with the rest and fades out with them, short of the node.
        for (let n = strands.length - 1; n >= (lost ? 0 : 1); n--) stroke(strands[n]);

        // Untangled, the greys are the page's column lines: they carry on under the text, quieter, and run out.
        const quiet = lost ? 0 : 0.26;
        const fade = ctx.createLinearGradient(0, nodeY - 90, 0, nodeY);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(1, `rgba(0,0,0,${1 - quiet})`);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.fillStyle = fade;
        ctx.fillRect(0, nodeY - 90, W, H); // and on down: a strand that never straightened overshoots the node
        ctx.globalCompositeOperation = 'source-over';
        if (quiet) {
            const run = ctx.createLinearGradient(0, nodeY, 0, H);
            run.addColorStop(0, ink);
            run.addColorStop(0.7, ink);
            run.addColorStop(1, 'transparent');
            ctx.strokeStyle = run;
            ctx.globalAlpha = quiet * clamp((age - 0.8) / 0.6, 0, 1);
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let k = 1; k <= lanes; k++) {
                const x = Math.round(left + k * lane) + 0.5;
                ctx.moveTo(x, nodeY);
                ctx.lineTo(x, H);
            }
            ctx.stroke();
        }
        if (!lost) stroke(strands[0]);
    };

    /** Lets the pushed points swing back. False once every strand is at rest again. */
    const settle = (dt: number) => {
        let moving = 0;
        const spread = Math.min(0.18 * dt * 60, 0.4);
        for (const { ux, uy, vx, vy } of strands) {
            for (let i = 1; i < POINTS - 1; i++) {
                vx[i] += (-STIFF * ux[i] - DRAG * vx[i]) * dt;
                vy[i] += (-STIFF * uy[i] - DRAG * vy[i]) * dt;
                // A push travels along the strand rather than staying where it landed.
                ux[i] += vx[i] * dt + spread * (ux[i - 1] + ux[i + 1] - 2 * ux[i]);
                uy[i] += vy[i] * dt + spread * (uy[i - 1] + uy[i + 1] - 2 * uy[i]);
                moving = Math.max(moving, Math.abs(ux[i]), Math.abs(uy[i]), Math.abs(vx[i]) / 20, Math.abs(vy[i]) / 20);
            }
        }
        if (moving > 0.05) return true;
        for (const st of strands) for (const a of [st.ux, st.uy, st.vx, st.vy]) a.fill(0);
        return false;
    };

    const frame = (now: number) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        age += dt;
        energy *= Math.exp(-dt / 0.9);
        t += dt * energy * 0.9;
        if (ringing) ringing = settle(dt);
        draw();
        // Nothing moves on its own: the loop stops as soon as the intro is over and the tangle is still.
        raf = visible && (age < INTRO || energy > 0.004 || ringing) ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
        if (raf || !visible) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    };

    const paint = () => {
        const style = getComputedStyle(canvas);
        ink = style.color; // the greys: mixed opaque in thread.css, so strokes that overlap do not darken
        thread = style.getPropertyValue('--color-thread').trim();
        draw();
    };

    const measure = () => {
        const box = canvas.getBoundingClientRect();
        const node = end.getBoundingClientRect();
        dpr = Math.min(devicePixelRatio || 1, 2);
        W = box.width;
        H = box.height;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        left = node.left + node.width / 2 - box.left;
        width = W - 2 * left;
        nodeY = node.top + node.height / 2 - box.top;
        const n = W < 640 ? 6 : 12;
        if (n !== lanes) {
            lanes = n;
            build();
        }
        paint();
    };

    const listeners = new AbortController();
    const { signal } = listeners;

    if (!reduced) {
        if (!lost)
            window.addEventListener(
                'scroll',
                () => {
                    // Reading on is what pulls the knot straight: solved by the time it leaves the screen.
                    calm = clamp(scrollY / Math.max(nodeY - 110, 1), 0, 1) * SOLVED;
                    wake();
                },
                { signal, passive: true }
            );
        window.addEventListener(
            'pointermove',
            e => {
                if (e.pointerType !== 'mouse' || !visible) return;
                const box = canvas.getBoundingClientRect();
                const x = e.clientX - box.left;
                const y = e.clientY - box.top;
                const dx = x - mouse.x;
                const dy = y - mouse.y;
                const fresh = e.timeStamp - mouse.at < 120;
                mouse.x = x;
                mouse.y = y;
                mouse.at = e.timeStamp;
                // Only a continuous stroke through the tangle counts, not a pointer arriving from elsewhere.
                if (!fresh || y < -REACH || y > nodeY + REACH) return;
                energy = Math.min(1, energy + Math.hypot(dx, dy) * 0.004);
                const px = clamp(dx, -60, 60) * 7;
                const py = clamp(dy, -60, 60) * 7;
                for (const st of strands) {
                    for (let i = 1; i < POINTS - 1; i++) {
                        const d = ((st.x[i] - x) ** 2 + (st.y[i] - y) ** 2) / REACH ** 2;
                        if (d >= 1) continue;
                        st.vx[i] += px * (1 - d) ** 2;
                        st.vy[i] += py * (1 - d) ** 2;
                        ringing = true;
                    }
                }
                wake();
            },
            { signal, passive: true }
        );
    }

    // Render only while it is on screen.
    const observer = new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) wake();
        else {
            cancelAnimationFrame(raf);
            raf = 0;
        }
    });
    observer.observe(canvas);
    const resizer = new ResizeObserver(measure);
    resizer.observe(host);
    // The canvas paints with the page's own colours, so it has to hear about a theme change.
    const themes = new MutationObserver(paint);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
        visible = false;
        cancelAnimationFrame(raf);
        listeners.abort();
        observer.disconnect();
        resizer.disconnect();
        themes.disconnect();
    };
}
