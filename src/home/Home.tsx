/*
 * Home screen as a loading screen: Zelkea's main entrance at night in the rooms' hand-drawn style
 * (ink lines over colour washes, drawn after a photo of the real entrance), a burglar caught
 * mid-run through the open glass doors, a heartbeat pulse, flickering police lights, a big
 * logotype, and a loading spinner that turns into the PLAY button. At the bottom left a
 * small line says whether WebMCP is available. Everything stays in this file (hackathon: no
 * shared refactorings across branches).
 */

import { useEffect, useState } from 'react';

import { INK, SketchDefs } from '../drawing/sketch';

/** Chrome's WebMCP setup steps (the `chrome://flags` page cannot be linked from a website). */
const SETUP_URL = 'https://developer.chrome.com/docs/ai/webmcp';

/** Official WebMCP extension for Chrome: lets an AI see and call the page's tools. */
const EXTENSION_URL =
    'https://chromewebstore.google.com/detail/webmcp-model-context-tool/gbpdfapgefenggkahomfgkhfehlcenpd';

/** How long the (fake) loading takes before the PLAY button appears. */
const LOAD_MS = 2600;
/** One police-light cycle: red flashes twice, then blue twice. */
const STROBE_MS = 1100;
/** Police lights are switched off for now. */
const POLICE_LIGHTS_ON = false;

type HomeProps = {
    /** Starts the game in the entry. */
    onStart: () => void;
};

function prefersReducedMotion() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Starts an endless Web Animation on mount, unless the user prefers reduced motion. */
function loop(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    return (element: Element | null) => {
        if (!element || prefersReducedMotion()) {
            return;
        }
        const animation = element.animate(keyframes, { iterations: Infinity, ...options });
        return () => animation.cancel();
    };
}

/** Opacity keyframes for two quick flashes, starting at `start` (0–1) of the strobe cycle. */
function doubleFlash(start: number): Keyframe[] {
    return [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: start },
        { opacity: 1, offset: start + 0.04 },
        { opacity: 0, offset: start + 0.12 },
        { opacity: 1, offset: start + 0.18 },
        { opacity: 0, offset: start + 0.3 },
        { opacity: 0, offset: 1 },
    ];
}

export default function Home({ onStart }: HomeProps) {
    const webMcpAvailable = document.modelContext !== undefined;
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setLoaded(true), LOAD_MS);
        return () => clearTimeout(timer);
    }, []);

    return (
        <section className="fixed inset-0 overflow-hidden bg-[#f7f5ef] text-white select-none">
            {/* The drawing pulses like a heartbeat */}
            <div
                className="absolute inset-0"
                ref={loop(
                    [
                        { transform: 'scale(1)', filter: 'brightness(1)' },
                        { transform: 'scale(1.015)', filter: 'brightness(1.03)', offset: 0.15 },
                        { transform: 'scale(1.003)', filter: 'brightness(1)', offset: 0.35 },
                        { transform: 'scale(1.01)', filter: 'brightness(1.015)', offset: 0.5 },
                        { transform: 'scale(1)', filter: 'brightness(1)' },
                    ],
                    { duration: 1600, easing: 'ease-out' },
                )}
            >
                <EntranceDrawing />
            </div>

            {POLICE_LIGHTS_ON && <PoliceLights />}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(11,16,48,0.7)_100%)]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b1030]/80 to-transparent" />

            <Logotype />

            {/* Bottom left: WebMCP status */}
            <p
                className="absolute bottom-6 left-5 max-w-[45%] text-sm text-white/75 sm:bottom-10 sm:left-12"
                role="status"
            >
                {webMcpAvailable ? (
                    <span className="text-[#7dffb2]">● WebMCP detected: your AI can join.</span>
                ) : (
                    <>
                        ○ No WebMCP yet:{' '}
                        <a
                            href={SETUP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white underline decoration-[#ff3cac] decoration-2 underline-offset-4 hover:text-[#ff9ad5]"
                        >
                            enable WebMCP in Chrome
                        </a>{' '}
                        and{' '}
                        <a
                            href={EXTENSION_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white underline decoration-[#ff3cac] decoration-2 underline-offset-4 hover:text-[#ff9ad5]"
                        >
                            get the extension
                        </a>{' '}
                        so your AI can join.
                    </>
                )}
            </p>

            {/* Bottom right: spinner, then the button; only with WebMCP (the AI is needed to play) */}
            <div className="absolute right-5 bottom-6 sm:right-12 sm:bottom-10">
                {!webMcpAvailable ? null : loaded ? (
                    <button
                        type="button"
                        onClick={onStart}
                        autoFocus
                        className="-skew-x-6 cursor-pointer font-['Anton',sans-serif] text-4xl tracking-wide text-white uppercase transition-transform hover:scale-110 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-5xl"
                        style={{ textShadow: '0 4px 0 rgba(0,0,0,0.6), 0 0 24px rgba(138,77,255,0.6)' }}
                    >
                        Play
                    </button>
                ) : (
                    <div className="flex items-center gap-3 py-4" role="status">
                        <span className="h-7 w-7 animate-spin rounded-full border-4 border-white/25 border-t-white" />
                        <span className="font-['Anton',sans-serif] text-xl tracking-[0.25em] text-white/85 uppercase">
                            Loading
                        </span>
                    </div>
                )}
            </div>
        </section>
    );
}

/** Logotype: "AI BREAKOUT" on one line in white. */
function Logotype() {
    return (
        <div className="absolute top-6 left-6 sm:top-12 sm:left-14">
            <h1
                className="-skew-x-6 font-['Anton',sans-serif] text-5xl leading-none tracking-wide text-white uppercase sm:text-7xl"
                style={{ textShadow: '0 4px 0 rgba(0,0,0,0.6), 0 0 24px rgba(138,77,255,0.6)' }}
            >
                AI Breakout
            </h1>
        </div>
    );
}

/** Police light bar off screen: red flashes from the top left, then blue from the top right. */
function PoliceLights() {
    return (
        <>
            <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_0%,rgba(255,30,50,0.55),rgba(255,30,50,0.1)_45%,transparent_70%)] opacity-0 mix-blend-multiply"
                ref={loop(doubleFlash(0), { duration: STROBE_MS })}
            />
            <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,rgba(30,90,255,0.55),rgba(30,90,255,0.1)_45%,transparent_70%)] opacity-0 mix-blend-multiply"
                ref={loop(doubleFlash(0.5), { duration: STROBE_MS })}
            />
        </>
    );
}

/*
 * Façade lines of the entrance (drawing coordinates follow the photo, 1800×1356): the glass front
 * recedes to the right, so its top beam rises and its sill falls towards the right.
 */
const topBeam = (x: number) => 352 - 0.322 * (x - 478);
const doorHead = (x: number) => 530 - 0.138 * (x - 478);
const sill = (x: number) => 1005 + 0.27 * (x - 478);
/** Lobby floor line behind the glass. */
const lobbyFloor = (x: number) => 950 + 0.03 * (x - 478);

/** Quad between screen x1..x2 bounded above and below by two façade lines. */
function band(x1: number, x2: number, upper: (x: number) => number, lower: (x: number) => number) {
    return `${x1},${upper(x1)} ${x2},${upper(x2)} ${x2},${lower(x2)} ${x1},${lower(x1)}`;
}

/** The entrance in the rooms' hand-drawn style: colour washes, then ink lines on top. */
function EntranceDrawing() {
    return (
        <svg viewBox="0 0 1800 1356" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <SketchDefs />
            <defs>
                <radialGradient id="home-lamp-glow">
                    <stop offset="0" stopColor="#fff4c9" stopOpacity={0.9} />
                    <stop offset="1" stopColor="#fff4c9" stopOpacity={0} />
                </radialGradient>
            </defs>

            {/* Colour washes */}
            <g filter="url(#wash)" opacity={0.9}>
                <rect x={-600} y={-600} width={3000} height={2600} fill="#e9e6df" />
                <polygon points="-600,-600 520,-600 90,268 -600,300" fill="#2b2c36" />
                <rect x={-600} y={262} width={690} height={820} fill="#9aa0a8" />
                <polygon points="90,268 478,352 478,1005 90,1075" fill="#f5f3ee" />
                {/* Lobby behind the glass: white walls, dark mezzanine above the doors, grey floor */}
                <polygon points={band(478, 1800, topBeam, lobbyFloor)} fill="#efece6" />
                <polygon points={band(940, 1800, topBeam, doorHead)} fill="#5d616b" />
                <polygon points={band(478, 1800, lobbyFloor, sill)} fill="#8e8f93" />
                {/* Floor in front of the façade */}
                <polygon points="-600,1080 90,1075 478,1005 2400,1520 2400,2000 -600,2000" fill="#d9d7d1" />
                {/* Purple Zelkea sign on the wall */}
                <rect x={193} y={633} width={193} height={192} fill="#7b3f8c" />
                {/* Rug */}
                <polygon points="960,985 1590,940 1600,975 1370,1040" fill="#e3d6c2" />
                {/* Glass tint over the closed panes */}
                <polygon points={band(478, 1060, topBeam, sill)} fill="#bfe1ee" opacity={0.35} />
                <polygon points={band(1380, 1800, topBeam, sill)} fill="#bfe1ee" opacity={0.35} />
            </g>

            {/* Lamp glow under the ink */}
            {[
                [420, 470],
                [717, 392],
                [1295, 238],
                [1770, 258],
            ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y + 40} r={150} fill="url(#home-lamp-glow)" />
            ))}

            <g
                filter="url(#hand-drawn)"
                fill="none"
                stroke={INK}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                {/* Ceiling: dark corner with a cable tray, wall and pillar edges */}
                <path d="M 90 268 L 520 -40" />
                <path d="M -40 236 L 330 -20 M 0 262 L 360 4" strokeWidth={3} />
                <path d="M 90 268 L 90 1075 M 90 268 L 478 352" />
                <path d="M -600 1080 L 90 1075 L 478 1005" />
                <Lobby />
                <Facade />
                {/* Doormat */}
                <polygon points="672,1225 960,1140 1460,1262 1180,1420" fill="#2e2e33" />
                {/* Purple sign lettering */}
                <text
                    x={290}
                    y={745}
                    textAnchor="middle"
                    fontFamily="'Trebuchet MS', sans-serif"
                    fontSize={52}
                    fill="#ffffff"
                    stroke="none"
                >
                    zelkea
                </text>
                <text
                    x={290}
                    y={782}
                    textAnchor="middle"
                    fontFamily="'Trebuchet MS', sans-serif"
                    fontSize={17.5}
                    fill="#ffffff"
                    stroke="none"
                >
                    Ideas, engineered.
                </text>
                <rect x={193} y={633} width={193} height={192} />
                <PendantLamp x={420} y={470} cordTop={262} small />
                <PendantLamp x={717} y={392} cordTop={150} />
                <PendantLamp x={1295} y={238} cordTop={-40} />
                <PendantLamp x={1770} y={258} cordTop={-40} />
                <Burglar x={1215} y={1100} scale={1.15} />
            </g>
        </svg>
    );
}

type Tree = { cx: number; baseY: number; height: number; width: number };

/** Big Christmas tree behind the right door, standing on the lobby floor (same style as the reception's). */
const BIG_TREE: Tree = { cx: 1660, baseY: lobbyFloor(1660), height: 500, width: 300 };

/** Deterministic spread in [-1, 1], so ornaments and lights look scattered but never move. */
function spread(index: number, phase: number) {
    return Math.sin(index * 2.399 + phase);
}

/** Points inside the tree's outline: `count` positions from the top down. */
function treePoints(tree: Tree, count: number, phase: number) {
    const top = tree.baseY - tree.height;
    return Array.from({ length: count }, (_, i) => {
        const t = (i + 1) / (count + 1);
        const halfWidth = (tree.width / 2) * (0.15 + 0.75 * t);
        return { x: tree.cx + halfWidth * spread(i, phase), y: top + 30 + t * (tree.height - 70) };
    });
}

const ORNAMENT_COLOURS = ['#7b3fa0', '#b07cc6', '#f3f1ec', '#5a2a82'];

/**
 * Decorated Christmas tree, copied from the reception: three tiers, purple and white baubles,
 * lit fairy lights, purple spire, silver presents.
 */
function ChristmasTree({ tree }: { tree: Tree }) {
    const { cx, baseY, height, width } = tree;
    const top = baseY - height;
    const tiers = [
        { apex: top, bottom: top + height * 0.42, w: width * 0.55 },
        { apex: top + height * 0.2, bottom: top + height * 0.7, w: width * 0.8 },
        { apex: top + height * 0.42, bottom: baseY - height * 0.08, w: width },
    ];
    return (
        <g>
            {/* Trunk */}
            <rect x={cx - 10} y={baseY - height * 0.1} width={20} height={height * 0.1} fill="#6b4a2f" />
            {tiers.map(({ apex, bottom, w }) => {
                const teeth = Array.from({ length: 7 }, (_, i) => {
                    const x = cx + w / 2 - (i * w) / 6;
                    return `${x},${bottom + (i % 2 === 0 ? 0 : -10)}`;
                }).join(' ');
                return <polygon key={apex} points={`${cx},${apex} ${teeth}`} fill="#3f7a3c" />;
            })}
            {/* Lit fairy lights */}
            <g stroke="none" fill="#ffe9a8" filter="url(#neon-glow)">
                {treePoints(tree, 26, 0.5).map(({ x, y }) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} />
                ))}
            </g>
            {/* Baubles */}
            {treePoints(tree, 14, 2).map(({ x, y }, i) => (
                <circle
                    key={`${x}-${y}`}
                    cx={x}
                    cy={y}
                    r={7}
                    fill={ORNAMENT_COLOURS[i % ORNAMENT_COLOURS.length]}
                    strokeWidth={2}
                />
            ))}
            {/* Purple spire on top */}
            <path
                d={`M ${cx} ${top - 40} L ${cx + 6} ${top - 8} L ${cx - 6} ${top - 8} Z`}
                fill="#7b3fa0"
                strokeWidth={2}
            />
            <circle cx={cx} cy={top - 6} r={7} fill="#7b3fa0" strokeWidth={2} />
            {/* Silver presents */}
            <rect x={cx - 70} y={baseY - 34} width={50} height={36} fill="#c9ccd1" strokeWidth={3} />
            <rect x={cx + 10} y={baseY - 28} width={60} height={30} fill="#d9dbe0" strokeWidth={3} />
            <path
                d={`M ${cx - 45} ${baseY - 34} L ${cx - 45} ${baseY + 2} M ${cx + 40} ${baseY - 28} L ${cx + 40} ${baseY + 2}`}
                stroke="#8a8f96"
                strokeWidth={3}
            />
        </g>
    );
}

/** Lobby seen through the glass: dark door, sofa, table and a big lit Christmas tree. */
function Lobby() {
    return (
        <g>
            <path d={`M 478 ${lobbyFloor(478)} L 1800 ${lobbyFloor(1800)}`} strokeWidth={3} />
            {/* Dark door on the left */}
            <rect x={750} y={655} width={78} height={300} fill="#2b2c36" strokeWidth={4} />
            {/* Dark sofa and the wooden table */}
            {/* Sofa angled with the floor so both feet stand on it */}
            <g transform="rotate(2.4 1110 966)">
                <rect x={1205} y={845} width={140} height={45} rx={10} fill="#3a3b46" strokeWidth={4} />
                <rect x={1088} y={890} width={410} height={40} rx={8} fill="#2b2c36" strokeWidth={4} />
                <path d="M 1110 930 L 1110 966 M 1480 930 L 1480 966" strokeWidth={4} />
            </g>
            <rect x={1160} y={935} width={135} height={14} fill="#b98a5e" strokeWidth={3} />
            <path d="M 1180 949 L 1180 1000 M 1278 949 L 1278 1000" strokeWidth={4} />
            {/* Big lit Christmas tree behind the right door, in the reception's style */}
            <circle
                cx={BIG_TREE.cx}
                cy={BIG_TREE.baseY - 260}
                r={240}
                fill="url(#home-lamp-glow)"
                stroke="none"
                opacity={0.6}
            />
            <ChristmasTree tree={BIG_TREE} />
        </g>
    );
}

/** Vertical façade post at screen x between two façade lines. */
function post(x: number, from: (x: number) => number, to: (x: number) => number, width: number) {
    return <path key={`${x}-${width}`} d={`M ${x} ${from(x)} L ${x} ${to(x)}`} strokeWidth={width} />;
}

/** Façade beam across the whole front along a façade line. */
function beam(line: (x: number) => number, width: number) {
    return <path d={`M 478 ${line(478)} L 1800 ${line(1800)}`} strokeWidth={width} />;
}

/** Black glass façade: top beam, door head, sill, mullions and the open sliding doors. */
function Facade() {
    return (
        <g>
            {beam(topBeam, 12)}
            {beam(doorHead, 34)}
            {beam(sill, 10)}
            {[478, 940, 1530].map((x) => post(x, topBeam, sill, x === 478 ? 12 : 20))}
            {[598, 742].map((x) => post(x, topBeam, sill, 8))}
            {post(848, doorHead, sill, 8)}
            {post(1190, topBeam, doorHead, 8)}
            {/* Sliding doors pushed aside: left door in front of the fixed pane, right door panel */}
            {post(1060, doorHead, sill, 10)}
            {post(960, doorHead, sill, 8)}
            {post(1380, doorHead, sill, 10)}
            {post(1500, doorHead, sill, 8)}
            {post(1760, topBeam, sill, 8)}
            {/* Door sensor on the door head */}
            <rect x={1020} y={doorHead(1020) - 6} width={70} height={14} fill="#2b2c36" strokeWidth={3} />
            {/* Reflections on the glass */}
            <g stroke="#ffffff" strokeWidth={4} opacity={0.7}>
                <path d="M 520 760 L 570 700 M 660 880 L 715 815 M 1420 760 L 1470 700" />
            </g>
        </g>
    );
}

/** Dome pendant lamp on a cord, with a bright underside. */
function PendantLamp({ x, y, cordTop, small = false }: { x: number; y: number; cordTop: number; small?: boolean }) {
    const r = small ? 44 : 56;
    return (
        <g>
            <path d={`M ${x} ${cordTop} L ${x} ${y - r * 0.7}`} strokeWidth={3} />
            <path
                d={`M ${x - r} ${y} Q ${x - r} ${y - r * 0.75} ${x} ${y - r * 0.75} Q ${x + r} ${y - r * 0.75} ${x + r} ${y} Z`}
                fill="#3a3b46"
            />
            <ellipse cx={x} cy={y} rx={r - 4} ry={r * 0.16} fill="#fff8dc" strokeWidth={3} />
        </g>
    );
}

/** A thick limb: ink outline with a coloured core, like the rooms' drawings. */
function Limb({ d, colour, width }: { d: string; colour: string; width: number }) {
    return (
        <g>
            <path d={d} strokeWidth={width + 8} />
            <path d={d} stroke={colour} strokeWidth={width} />
        </g>
    );
}

/**
 * Small rolling ball robot in Zelkea purple, the burglar's loot: white ball body with purple
 * panel rings, a dome head with a purple band, one big lens and an antenna. Ball centre at (x, y).
 */
function StolenRobot({ x, y }: { x: number; y: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(-12) scale(1.3)`}>
            {/* Ball body with purple panels */}
            <circle r={30} fill="#f3f1ec" strokeWidth={4} />
            <circle cx={-8} cy={6} r={13} fill="#7b3f8c" strokeWidth={3} />
            <circle cx={-8} cy={6} r={5} fill="#f3f1ec" strokeWidth={2} />
            <path d="M 10 -22 A 22 22 0 0 1 26 2" stroke="#9461a9" strokeWidth={5} />
            <path d="M 8 24 A 22 22 0 0 0 22 16" stroke="#9461a9" strokeWidth={5} />
            {/* Dome head */}
            <path d="M -18 -30 Q -18 -52 0 -52 Q 18 -52 18 -30 Z" fill="#f3f1ec" strokeWidth={3.5} />
            <rect x={-18} y={-36} width={36} height={6} fill="#7b3f8c" strokeWidth={2} />
            <circle cx={5} cy={-43} r={5} fill={INK} strokeWidth={2} />
            <circle cx={6.5} cy={-44.5} r={1.5} fill="#ffffff" stroke="none" />
            <path d="M -8 -52 L -10 -64" strokeWidth={2.5} />
            <circle cx={-10} cy={-66} r={2.5} fill="#9461a9" strokeWidth={1.5} />
        </g>
    );
}

/** Burglar caught mid-run into the lobby: hoodie, beanie, mask, a stolen robot. Feet at (x, y). */
function Burglar({ x, y, scale }: { x: number; y: number; scale: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <ellipse cx={-10} cy={4} rx={100} ry={12} fill="#1d1d1f" opacity={0.25} stroke="none" />
            {/* Speed lines */}
            <path d="M -190 -180 L -110 -180 M -215 -140 L -125 -140 M -180 -96 L -115 -96" strokeWidth={4} />
            {/* Stolen robot, clamped under the back arm */}
            <StolenRobot x={-58} y={-206} />
            {/* Back arm, back leg and shoe */}
            <Limb d="M 22 -232 L -18 -196 L -48 -168" colour="#2f2f3a" width={14} />
            <Limb d="M -6 -138 L -46 -82 L -96 -58" colour="#3a3a48" width={20} />
            <path d="M -92 -66 L -124 -74 L -130 -56 L -98 -48 Z" fill="#f3f1ec" />
            {/* Hoodie torso, leaning into the run */}
            <path d="M -22 -132 L 26 -132 L 58 -240 L 8 -258 Z" fill="#2f2f3a" />
            {/* Front leg and shoe */}
            <Limb d="M 6 -138 L 58 -96 L 50 -12" colour="#3a3a48" width={20} />
            <path d="M 38 -14 L 92 -12 L 94 3 L 36 3 Z" fill="#f3f1ec" />
            {/* Head: skin, beanie, mask */}
            <circle cx={60} cy={-276} r={19} fill="#e8b48f" />
            <path d="M 40 -278 Q 42 -304 64 -304 Q 84 -302 82 -280 Z" fill={INK} />
            <rect x={44} y={-282} width={38} height={10} rx={4} fill={INK} strokeWidth={2} />
            <circle cx={72} cy={-277} r={2.5} fill="#ffffff" stroke="none" />
            {/* Front arm swinging forward, gloved hand */}
            <Limb d="M 42 -232 L 82 -204 L 114 -222" colour="#2f2f3a" width={14} />
            <circle cx={118} cy={-224} r={9} fill={INK} />
        </g>
    );
}
