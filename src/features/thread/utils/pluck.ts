const STIFF = 420; // a plucked rule rings at about 3 Hz
const DRAG = 5.2; // and is still again within a second
const PEAK = 520; // px/s: caps the bow at roughly 26px however fast the pointer was

interface Ring {
    /** Where along the rule it was plucked, and how wide the rule is, in px. */
    x: number;
    w: number;
    /** How far it is bowed, and how fast that is changing. */
    a: number;
    v: number;
}

const rules = new Set<SVGSVGElement>();
const ringing = new Map<SVGSVGElement, Ring>();
const mouse = { y: 0, at: 0 };
let raf = 0;
let last = 0;

const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    for (const [rule, r] of ringing) {
        r.v += (-STIFF * r.a - DRAG * r.v) * dt;
        r.a += r.v * dt;
        if (Math.abs(r.a) < 0.2 && Math.abs(r.v) < 4) {
            ringing.delete(rule);
            rule.removeAttribute('data-ringing');
        } else rule.firstElementChild!.setAttribute('d', `M0 .5Q${r.x} ${2 * r.a + 0.5} ${r.w} .5`);
    }
    raf = ringing.size ? requestAnimationFrame(tick) : 0;
};

const onMove = (e: PointerEvent) => {
    const dt = e.timeStamp - mouse.at;
    // Only a continuous stroke plucks: a pointer arriving from elsewhere has not crossed anything.
    if (e.pointerType === 'mouse' && dt > 0 && dt < 120) {
        for (const rule of rules) {
            const box = rule.getBoundingClientRect();
            if (e.clientX < box.left || e.clientX > box.right) continue;
            if ((mouse.y - box.top) * (e.clientY - box.top) > 0) continue; // still on the same side of it
            const r = ringing.get(rule) ?? { x: 0, w: 0, a: 0, v: 0 };
            r.x = e.clientX - box.left;
            r.w = box.width;
            r.v = Math.min(Math.max(r.v + ((e.clientY - mouse.y) / dt) * 400, -PEAK), PEAK);
            ringing.set(rule, r);
            rule.setAttribute('data-ringing', '');
        }
        if (ringing.size && !raf) {
            last = performance.now();
            raf = requestAnimationFrame(tick);
        }
    }
    mouse.y = e.clientY;
    mouse.at = e.timeStamp;
};

/**
 * Makes a hairline a string: a mouse crossing it plucks it, and it rings until it is straight again.
 * `rule` is an `<svg>` holding one `<path>`. Returns its teardown.
 */
export function string(rule: SVGSVGElement): () => void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    if (!rules.size) window.addEventListener('pointermove', onMove, { passive: true });
    rules.add(rule);
    return () => {
        rules.delete(rule);
        ringing.delete(rule);
        if (!rules.size) window.removeEventListener('pointermove', onMove);
    };
}
