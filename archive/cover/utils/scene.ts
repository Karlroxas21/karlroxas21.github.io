import {
    Box3,
    Color,
    CustomBlending,
    DirectionalLight,
    Euler,
    Float32BufferAttribute,
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    InstancedMesh,
    MathUtils,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    NeutralToneMapping,
    OneFactor,
    OneMinusSrcAlphaFactor,
    PerspectiveCamera,
    PMREMGenerator,
    Quaternion,
    Ray,
    Scene,
    ShaderMaterial,
    Vector3,
    WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** A 6×6×6 monolith is exactly 8 services of 3×3×3. Change one number and the cube stops adding up. */
const SERVICES = 8;
const PER_SERVICE = 27;
const COUNT = SERVICES * PER_SERVICE;
const MONOLITH = SERVICES; // pose/centre index of the monolith, right after the services

const FOV = 12; // near-orthographic, so the cubes at the ends of the row don't stretch
const TILT = 0.5;
const YAW = -0.63;
const LABEL = 22; // px a link keeps free for its text, below its cube
const SIZE = 0.93; // cubelet edge in cells: a hairline of daylight between neighbours
const QUARTER = Math.PI / 2;
const SCRAMBLE = 14; // twists the monolith is tangled by
const CAP = 48; // twists a visitor may pile on before it sorts itself out anyway
const SPLIT = 1.4; // seconds, solved monolith → services
const CRACK = 0.14; // share of that spent opening along the three middle planes
const FLIGHT = 0.42; // share of that one service spends in the air

// Five numbers per cube (8 services, then the monolith): yaw, pitch, lift, turn, press. Then three for the scene.
const STRIDE = 5;
const WHOLE = (SERVICES + 1) * STRIDE; // how tangled the monolith is, 0..1
const SCROLL = WHOLE + 1; // how far the cover has scrolled away, 0..1
const GLOW = WHOLE + 2; // 0 by day (shadows), 1 by night (lights)

// Notion's text colours in row order, so the cover speaks the page's own palette.
const PALETTE = {
    light: [0x337ea9, 0x448361, 0xcb912f, 0xd9730d, 0xd44c47, 0xc14c8a, 0x9065b0, 0x787774],
    dark: [0x5e87c9, 0x529e72, 0xca9849, 0xc77d48, 0xdf5452, 0xd15796, 0x9d68d3, 0x9b9b9b],
};

const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
// Where each service sits inside the solved monolith, in the order the row reads them left to right.
const OCTANT = Array.from(
    { length: SERVICES },
    (_, k) => new Vector3(k & 4 ? 1.5 : -1.5, k & 1 ? -1.5 : 1.5, k & 2 ? -1.5 : 1.5)
);
const BOX = new Box3(new Vector3(-3, -3, -3), new Vector3(3, 3, 3));
const FIDGET = [2, 1, 0]; // the axis hover twist n turns about: the top layer first (n starts at 1), then the sides

// Same curve as cubic-bezier(0.77, 0, 0.175, 1): things moving on screen ease in and out.
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

const grid = (n: number, size: number) =>
    new Vector3(n % size, Math.floor(n / size) % size, Math.floor(n / size / size)).subScalar((size - 1) / 2);

/** A quarter turn of one layer of the monolith. `layer` is that layer's coordinate, -2.5 to 2.5. */
interface Move {
    axis: number;
    layer: number;
    dir: number;
}

export interface CoverStatus {
    /** Services that have reached their link, left to right. */
    landed: number;
    /** Twists between the monolith and solved. */
    moves: number;
    /** true: services (or on the way there). false: monolith. */
    split: boolean;
    /** The scene is in the middle of changing from one to the other. */
    busy: boolean;
    /** A visitor put the monolith back and it is tangled again. */
    tangled: boolean;
}

export interface CoverScene {
    /** true: untangle the monolith and split it into services. false: put it back and tangle it. */
    split(on: boolean): void;
    /** Tangle the monolith a little more. */
    scramble(): void;
    /** Lift the service under the pointer or focus; -1 puts them all down. */
    hot(index: number): void;
    /** Push the service being clicked toward the page; -1 lets go. */
    press(index: number): void;
    setDark(dark: boolean): void;
    dispose(): void;
}

/**
 * Draws the monolith and its services into `canvas`. Each service sits wherever its `anchors[i]`
 * element is, so CSS owns the layout. Throws when WebGL is unavailable.
 */
export function createScene(
    canvas: HTMLCanvasElement,
    anchors: HTMLElement[],
    onChange: (status: CoverStatus) => void
): CoverScene {
    const root = canvas.parentElement!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = NeutralToneMapping; // the only one that leaves the palette's hues alone
    const scene = new Scene();
    const camera = new PerspectiveCamera(FOV);

    // A studio to reflect: it is what makes the blocks read as objects rather than as flat colour.
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const studio = pmrem.fromScene(room, 0.04);
    scene.environment = studio.texture;
    scene.environmentIntensity = 0.72;
    room.dispose();
    pmrem.dispose();
    const sun = new DirectionalLight(0xffffff, 1.1);
    sun.position.set(-0.6, 1, 0.9);

    const geometry = new RoundedBoxGeometry(1, 1, 1, 3, 0.13);
    const material = new MeshStandardMaterial({ roughness: 0.42 });
    const mesh = new InstancedMesh(geometry, material, COUNT);
    mesh.frustumCulled = false; // instances fly far outside the geometry's own bounds

    // One soft disc per cubelet on the page behind it: its shadow by day, its own light by night.
    const discs = new InstancedBufferGeometry();
    discs.instanceCount = COUNT;
    const quad = [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0];
    const spots = new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
    const tints = new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
    discs
        .setAttribute('position', new Float32BufferAttribute(quad, 3))
        .setAttribute('spot', spots)
        .setAttribute('tint', tints);
    const haze = new ShaderMaterial({
        uniforms: { cell: { value: 12 }, glow: { value: 0 } },
        vertexShader: `
            attribute vec3 spot;
            attribute vec3 tint;
            uniform float cell;
            uniform float glow;
            varying vec2 vAt;
            varying vec4 vTint;
            void main() {
                float page = -3.6 * cell;
                float height = max(spot.z - page, 0.0);
                // The higher off the page, the further the shadow slides from the light and the softer it gets.
                float size = cell * 2.2 + height * 0.3;
                vTint = vec4(tint, pow(cell * 2.2 / size, 2.0));
                vAt = position.xy * 2.0;
                vec2 xy = spot.xy + vec2(0.26, -0.38) * height * (1.0 - glow) + position.xy * size * (1.0 + 1.5 * glow);
                gl_Position = projectionMatrix * viewMatrix * vec4(xy, page, 1.0);
            }`,
        fragmentShader: `
            uniform float glow;
            varying vec2 vAt;
            varying vec4 vTint;
            void main() {
                float soft = max(1.0 - dot(vAt, vAt), 0.0);
                float a = soft * soft * vTint.a;
                // Premultiplied: alpha darkens the page behind the canvas, colour with no alpha adds light to it.
                gl_FragColor = vec4(vTint.rgb * a * mix(0.02, 0.07, glow), a * 0.075 * (1.0 - glow));
            }`,
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
    });
    const blobs = new Mesh(discs, haze);
    blobs.frustumCulled = false;
    scene.add(sun, mesh, blobs);

    // A different tangle on every visit.
    let seed = (Math.random() * 2 ** 32) >>> 0;
    const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

    const cubelets = Array.from({ length: COUNT }, (_, i) => {
        const service = Math.floor(i / PER_SERVICE);
        const slot = grid(i % PER_SERVICE, 3);
        return {
            service,
            slot,
            /** Where it sits in the monolith right now, in cells from the centre. */
            cell: slot.clone().add(OCTANT[service]),
            shade: (rand() - 0.5) * 0.05, // no two blocks out of the same mould
        };
    });

    /** Every twist since solved. Walking it back is the whole solver. */
    const stack: Move[] = [];
    const turn = (m: Move) => {
        for (const c of cubelets) {
            if (Math.abs(c.cell.getComponent(m.axis) - m.layer) > 0.1) continue;
            c.cell
                .applyAxisAngle(AXES[m.axis], m.dir * QUARTER)
                .addScalar(-0.5)
                .round()
                .addScalar(0.5);
        }
    };
    const record = (m: Move) => {
        const top = stack[stack.length - 1];
        // A turn straight back is no turn at all.
        if (top && top.axis === m.axis && top.layer === m.layer && top.dir === -m.dir) stack.pop();
        else stack.push(m);
    };
    const shuffle = (): Move => {
        const top = stack[stack.length - 1];
        for (;;) {
            const m = { axis: Math.floor(rand() * 3), layer: Math.floor(rand() * 6) - 2.5, dir: rand() < 0.5 ? 1 : -1 };
            if (!top || top.axis !== m.axis || top.layer !== m.layer) return m;
        }
    };

    if (!reduced)
        for (let n = 0; n < SCRAMBLE; n++) {
            const m = shuffle();
            turn(m);
            stack.push(m);
        }
    if (import.meta.env.DEV) {
        [...stack].reverse().forEach(m => turn({ ...m, dir: -m.dir }));
        console.assert(
            cubelets.every(c => c.cell.distanceTo(c.slot.clone().add(OCTANT[c.service])) < 0.01),
            'cover: walking the stack back must put every cubelet home, or the monolith never solves'
        );
        stack.forEach(turn);
    }

    let apart = true; // what the scene is heading for: services, or the monolith
    let split = reduced ? 1 : 0; // 0 = one monolith, 1 = eight services
    let twist: {
        axis: number;
        layer: number;
        from: number;
        goal: number;
        t: number;
        dur: number;
        held: boolean; // a visitor's hand is on it: `from` follows the pointer
        keep: boolean; // goes on the stack when it lands (walking the stack back does not)
    } | null = null;
    let todo = 0; // twists still to tangle it by
    // Seconds to hold still, so a stage can be read. It opens on the tangle: there has to be a "before".
    let pause = reduced ? 0 : 0.4;
    let tempo = 0.11; // seconds per twist while untangling
    let played = reduced; // past the intro (or a visitor cut it short): from here on a tangle is their doing
    let sent = -1;
    let cell = 12; // px per cubelet
    let visible = false; // until the observer below says otherwise
    let raf = 0;
    let last = 0;
    let grab: { id: number; x: number; y: number; at: Vector3; face: number; tx: number; ty: number } | null = null;

    const pose = new Float32Array(WHOLE + 3);
    const goal = new Float32Array(pose.length);
    pose[WHOLE] = goal[WHOLE] = Math.min(stack.length / 8, 1);
    const centre = Array.from({ length: SERVICES + 1 }, () => new Vector3());
    const roll = new Float32Array(SERVICES); // how far each service rolls on its way out, in radians
    const fidget = new Uint8Array(SERVICES); // hover twists so far, so each one turns a different layer
    const side = new Int8Array(SERVICES).fill(1); // and which end of its axis that layer is on

    const qHome = new Quaternion();
    const qSlot = new Quaternion();
    const qSpin = new Quaternion();
    const qTwist = new Quaternion();
    const qFly = Array.from({ length: SERVICES }, () => new Quaternion());
    const qTurn = Array.from({ length: SERVICES }, () => new Quaternion());
    const mid = Array.from({ length: SERVICES }, () => new Vector3());
    const gap = new Float32Array(SERVICES);
    const euler = new Euler();
    const at = new Vector3();
    const size = new Vector3();
    const quat = new Quaternion();
    const matrix = new Matrix4();
    const colour = new Color();
    const ray = new Ray();
    const hit = new Vector3();

    const start = (m: Move, dur: number, keep: boolean) => {
        twist = { axis: m.axis, layer: m.layer, from: 0, goal: m.dir * QUARTER, t: 0, dur, held: false, keep };
    };

    const draw = () => {
        // Scrolling the cover away tips every cube back, as if the reader were looking over the top of them.
        const tilt = TILT + 0.5 * pose[SCROLL];
        // The monolith turns a little as it untangles, so the two ends of the story look different.
        qHome.setFromEuler(
            euler.set(tilt + pose[MONOLITH * STRIDE + 1], YAW + pose[MONOLITH * STRIDE] - 0.6 * pose[WHOLE], 0)
        );
        if (twist)
            qTwist.setFromAxisAngle(
                AXES[twist.axis],
                twist.held ? twist.from : MathUtils.lerp(twist.from, twist.goal, ease(twist.t / twist.dur))
            );

        let landed = 0;
        // Solved, the monolith first opens along its three middle planes: eight services were in there all along.
        const crack = 0.3 * ease(Math.min(split / CRACK, 1));
        for (let k = 0; split > 0 && k < SERVICES; k++) {
            const j = k * STRIDE;
            // Services leave one after another, left to right: a strangler fig, not a big bang.
            const u = MathUtils.clamp((split - CRACK - (k * (1 - CRACK - FLIGHT)) / (SERVICES - 1)) / FLIGHT, 0, 1);
            const t = ease(u);
            const hop = Math.sin(Math.PI * t); // up and toward the viewer, mid-flight only
            if (u > 0.97) landed++;

            // Each one rolls out like a die, by whole quarter turns: a cube looks the same after those.
            qSlot.setFromEuler(euler.set(tilt + pose[j + 1], YAW + pose[j], 0));
            qFly[k].slerpQuaternions(qHome, qSlot, t).multiply(qSpin.setFromAxisAngle(AXES[1], roll[k] * t));
            qTurn[k].setFromAxisAngle(AXES[FIDGET[fidget[k] % 3]], pose[j + 3]);
            mid[k]
                .copy(OCTANT[k])
                .multiplyScalar(cell * (1 + crack))
                .applyQuaternion(qHome)
                .add(centre[MONOLITH])
                .lerp(centre[k], t);
            mid[k].y += cell * hop;
            mid[k].z += cell * (6 * hop + 3.6 * pose[j + 2] - 0.8 * pose[j + 4]);
            // In the air and under the pointer a service comes apart a little: 27 pieces, not one block.
            gap[k] = cell * (1 + 0.25 * hop + 0.16 * pose[j + 2] - 0.05 * pose[j + 4]);
        }

        cubelets.forEach((c, i) => {
            const k = c.service;
            if (split > 0) {
                at.copy(c.slot);
                quat.copy(qFly[k]);
                if (c.slot.getComponent(FIDGET[fidget[k] % 3]) === side[k]) {
                    at.applyQuaternion(qTurn[k]);
                    quat.multiply(qTurn[k]);
                }
                at.multiplyScalar(gap[k]).applyQuaternion(qFly[k]).add(mid[k]);
            } else {
                at.copy(c.cell);
                quat.copy(qHome);
                if (twist && Math.abs(c.cell.getComponent(twist.axis) - twist.layer) < 0.1) {
                    at.applyQuaternion(qTwist);
                    quat.multiply(qTwist);
                }
                at.multiplyScalar(cell).applyQuaternion(qHome).add(centre[MONOLITH]);
            }
            mesh.setMatrixAt(i, matrix.compose(at, quat, size.setScalar(cell * SIZE)));
            at.toArray(spots.array, i * 3);
        });
        mesh.instanceMatrix.needsUpdate = true;
        spots.needsUpdate = true;
        haze.uniforms.glow.value = pose[GLOW];
        renderer.render(scene, camera);

        if (landed === SERVICES) played = true;
        // A twist being walked back has already left the stack, but it is not untangled yet.
        const moves = stack.length + (twist && !twist.keep ? 1 : 0);
        const busy = apart ? landed < SERVICES : split > 0 || todo > 0 || pause > 0;
        const key = (moves * 16 + landed) * 8 + (apart ? 4 : 0) + (busy ? 2 : 0) + (played ? 1 : 0);
        if (key !== sent) {
            sent = key;
            onChange({ landed, moves, split: apart, busy, tangled: played && moves > 0 });
        }
    };

    /** One tick of the story. False once there is nothing left to do but wait for the visitor. */
    const step = (dt: number): boolean => {
        if (twist) {
            if (twist.held) return false;
            twist.t += dt;
            if (twist.t < twist.dur) return true;
            const m = { axis: twist.axis, layer: twist.layer, dir: Math.round(twist.goal / QUARTER) };
            if (m.dir) {
                turn(m);
                if (twist.keep) record(m);
            }
            twist = null;
            if (apart && !stack.length) pause = 0.18; // solved: one beat to see it whole
            if (!apart && stack.length >= CAP) api.split(true); // enough: it sorts itself out anyway
            return true;
        }
        if (pause > 0) {
            pause -= dt;
            return true;
        }
        if (apart) {
            const m = stack.pop();
            if (m) start({ ...m, dir: -m.dir }, tempo, false);
            else if (split < 1) split = Math.min(1, split + dt / SPLIT);
            else return false;
        } else if (split > 0) {
            split = Math.max(0, split - dt / SPLIT);
            if (!split) pause = 0.12;
        } else if (todo > 0) {
            todo--;
            start(shuffle(), 0.075, true);
        } else return false;
        return true;
    };

    const frame = (now: number) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        let moving = step(dt);
        // Reduced motion: the whole story at once, and only its last frame drawn.
        while (reduced && moving) moving = step(1);
        goal[WHOLE] = Math.min(stack.length / 8, 1);
        for (let j = 0; j < pose.length; j++) {
            pose[j] = reduced ? goal[j] : MathUtils.damp(pose[j], goal[j], 9, dt);
            if (Math.abs(pose[j] - goal[j]) > 1e-3) moving = true;
            else pose[j] = goal[j];
        }
        draw();
        // Nothing moves on its own: the loop stops as soon as everything has settled.
        raf = moving && visible ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
        if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const measure = () => {
        const box = root.getBoundingClientRect();
        renderer.setSize(box.width, box.height, false);
        // Camera distance at which one world unit is one CSS pixel at z = 0, so DOM rects place the cubes.
        camera.position.z = box.height / 2 / Math.tan(MathUtils.degToRad(FOV / 2));
        camera.near = camera.position.z - 400;
        camera.far = camera.position.z + 400;
        camera.aspect = box.width / box.height;
        camera.updateProjectionMatrix();

        centre[MONOLITH].set(0, 0, 0);
        anchors.forEach((anchor, k) => {
            const r = anchor.getBoundingClientRect();
            centre[k].set(
                r.left + r.width / 2 - (box.left + box.width / 2),
                box.top + box.height / 2 - (r.top + (r.height - LABEL) / 2),
                0
            );
            centre[MONOLITH].addScaledVector(centre[k], 1 / SERVICES);
            cell = MathUtils.clamp(r.width / 6.6, 10, 21);
        });
        centre[MONOLITH].z = 3 * cell; // twice the cube, so twice as far off the page
        anchors.forEach((_, k) => {
            const dx = centre[k].x - centre[MONOLITH].x;
            roll[k] = Math.sign(dx) * QUARTER * MathUtils.clamp(Math.round(Math.abs(dx) / (cell * 5)), 1, 4);
        });
        haze.uniforms.cell.value = cell;
        draw(); // same task as the resize, or the cleared canvas flashes for a frame
    };

    /** The spot on the monolith under the pointer, in cells from its centre. Null when it misses. */
    const pick = (e: PointerEvent) => {
        const box = root.getBoundingClientRect();
        ray.origin.copy(camera.position);
        ray.direction
            .set(e.clientX - box.left - box.width / 2, box.top + box.height / 2 - e.clientY, 0)
            .sub(camera.position)
            .normalize();
        quat.copy(qHome).invert();
        ray.origin.sub(centre[MONOLITH]).applyQuaternion(quat).divideScalar(cell);
        ray.direction.applyQuaternion(quat);
        return ray.intersectBox(BOX, hit);
    };
    const idle = () => !apart && !twist && !split && !todo && pause <= 0;
    const layerAt = (axis: number) => MathUtils.clamp(Math.floor(grab!.at.getComponent(axis)) + 0.5, -2.5, 2.5);

    const release = (cancelled: boolean) => {
        if (!grab) return;
        if (twist?.held) {
            twist.held = false;
            twist.goal = !cancelled && Math.abs(twist.from) > 0.5 ? Math.sign(twist.from) * QUARTER : 0;
        } else if (!twist && !cancelled) {
            // A plain click makes a mess too: the layer under it turns, either way round.
            const axis = (grab.face + 1 + Math.floor(rand() * 2)) % 3;
            start({ axis, layer: layerAt(axis), dir: rand() < 0.5 ? 1 : -1 }, 0.14, true);
        }
        grab = null;
        root.style.cursor = '';
        wake();
    };

    const listeners = new AbortController();
    const { signal } = listeners;

    root.addEventListener(
        'pointerdown',
        e => {
            if (e.button || !idle() || !pick(e)) return;
            const sides = hit.toArray().map(Math.abs);
            grab = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                at: hit.clone(),
                face: sides.indexOf(Math.max(...sides)),
                tx: 0,
                ty: 0,
            };
            // It stops turning to face the cursor the moment it is held: a layer can't be dragged off a moving cube.
            for (const j of [MONOLITH * STRIDE, MONOLITH * STRIDE + 1]) goal[j] = pose[j];
            root.setPointerCapture(e.pointerId);
            root.style.cursor = 'grabbing';
            e.preventDefault(); // no text selection while a layer is being dragged
        },
        { signal }
    );
    root.addEventListener(
        'pointermove',
        e => {
            if (!grab) {
                if (e.pointerType === 'mouse') root.style.cursor = idle() && pick(e) ? 'grab' : '';
                return;
            }
            if (e.pointerId !== grab.id) return;
            const dx = e.clientX - grab.x;
            const dy = grab.y - e.clientY;
            if (!twist) {
                if (Math.hypot(dx, dy) < 6) return;
                // The grabbed face can turn about two axes. Take the one whose turn carries the spot along the drag.
                let axis = -1;
                let best = 0;
                for (let a = 0; a < 3; a++) {
                    if (a === grab.face) continue;
                    at.crossVectors(AXES[a], AXES[grab.face])
                        .multiplyScalar(Math.sign(grab.at.getComponent(grab.face)))
                        .applyQuaternion(qHome);
                    const length = Math.hypot(at.x, at.y);
                    const along = (dx * at.x + dy * at.y) / length;
                    if (length > 0.2 && Math.abs(along) > Math.abs(best)) {
                        best = along;
                        axis = a;
                        grab.tx = at.x / length;
                        grab.ty = at.y / length;
                    }
                }
                if (axis < 0) return;
                twist = { axis, layer: layerAt(axis), from: 0, goal: 0, t: 0, dur: 0.14, held: true, keep: true };
            }
            if (twist.held) twist.from = MathUtils.clamp((dx * grab.tx + dy * grab.ty) / (cell * 3), -1.7, 1.7);
            wake();
        },
        { signal }
    );
    root.addEventListener('pointerup', () => release(false), { signal });
    root.addEventListener('pointercancel', () => release(true), { signal });

    // Render only while the cover is on screen. Not content-visibility's skip event: a cover link that
    // was just clicked keeps focus, and the browser never skips a subtree that holds focus.
    const observer = new IntersectionObserver(
        entries => {
            visible = entries[entries.length - 1].isIntersecting;
            if (visible) wake();
            else {
                cancelAnimationFrame(raf);
                raf = 0;
            }
        },
        { rootMargin: '200px' }
    );
    observer.observe(root);

    const resizer = new ResizeObserver(measure);
    resizer.observe(root);

    if (!reduced) {
        // Every cube turns to face the cursor, wherever on the page it is.
        window.addEventListener(
            'pointermove',
            e => {
                if (!visible || grab || e.pointerType === 'touch') return;
                const box = root.getBoundingClientRect();
                const x = e.clientX - (box.left + box.width / 2);
                const y = box.top + box.height / 2 - e.clientY;
                for (let k = 0; k <= SERVICES; k++) {
                    goal[k * STRIDE] = MathUtils.clamp((x - centre[k].x) / 260, -1, 1) * 0.4;
                    goal[k * STRIDE + 1] = MathUtils.clamp((centre[k].y - y) / 200, -1, 1) * 0.3;
                }
                wake();
            },
            { signal, passive: true }
        );
        document.documentElement.addEventListener(
            'pointerleave',
            () => {
                for (let k = 0; k <= SERVICES; k++) goal[k * STRIDE] = goal[k * STRIDE + 1] = 0;
                wake();
            },
            { signal }
        );
        window.addEventListener(
            'scroll',
            () => {
                if (!visible) return;
                const box = root.getBoundingClientRect();
                goal[SCROLL] = MathUtils.clamp(-box.top / box.height, 0, 1);
                wake();
            },
            { signal, passive: true }
        );
    }

    const api: CoverScene = {
        split(on) {
            apart = on;
            if (!on) played = true;
            todo = on ? 0 : Math.max(SCRAMBLE - stack.length, 0);
            // However deep the tangle, it is walked back in about the same time: more twists, faster hands.
            tempo = MathUtils.clamp(1.5 / stack.length, 0.055, 0.115);
            wake();
        },
        scramble() {
            if (!apart) todo += 6;
            wake();
        },
        hot(index) {
            if (reduced) return;
            for (let k = 0; k < SERVICES; k++) goal[k * STRIDE + 2] = k === index ? 1 : 0;
            if (index >= 0) {
                const j = index * STRIDE + 3;
                // Fidgeting: one layer turns a quarter, and once it has settled the next hover turns another.
                if (Math.abs(pose[j] - goal[j]) < 0.01) {
                    pose[j] = goal[j] = 0;
                    // Of that axis's two outer layers, the one facing the viewer: a twist nobody sees is no fidget.
                    at.copy(AXES[FIDGET[++fidget[index] % 3]]).applyQuaternion(qFly[index]);
                    side[index] = at.z < 0 ? -1 : 1;
                }
                goal[j] += QUARTER;
            }
            wake();
        },
        press(index) {
            for (let k = 0; k < SERVICES; k++) goal[k * STRIDE + 4] = k === index ? 1 : 0;
            wake();
        },
        setDark(dark) {
            const palette = PALETTE[dark ? 'dark' : 'light'];
            goal[GLOW] = dark ? 1 : 0;
            if (!mesh.instanceColor) pose[GLOW] = goal[GLOW]; // first call: nothing to fade from
            cubelets.forEach((c, i) => {
                const hex = palette[c.service];
                mesh.setColorAt(i, colour.setHex(hex).offsetHSL(0, 0, c.shade));
                // The discs are written straight to the screen: they take the colour as displayed, not as lit.
                tints.setXYZ(i, (hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
            });
            mesh.instanceColor!.needsUpdate = true;
            tints.needsUpdate = true;
            wake();
        },
        dispose() {
            visible = false;
            cancelAnimationFrame(raf);
            listeners.abort();
            resizer.disconnect();
            observer.disconnect();
            root.style.cursor = '';
            studio.dispose();
            geometry.dispose();
            material.dispose();
            discs.dispose();
            haze.dispose();
            mesh.dispose();
            renderer.dispose();
        },
    };

    return api;
}
