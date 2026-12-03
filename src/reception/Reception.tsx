/*
 * Reception — not linked to the entry yet. The only interactions are two wall switches: room
 * lighting and Christmas-tree lighting.
 * Based on photos of the reception: round desk with a corrugated-metal front and a box of Sugus,
 * a glowing ring chandelier, steel roof trusses with skylights, plants, two decorated Christmas
 * trees, a table with sample products and a dark wall with the office door and the logo.
 * Everything stays in this file on purpose (hackathon: no shared refactorings across branches).
 * Same hand-drawn style and 1600×1000 viewBox as the entry. One-point perspective with the
 * vanishing point at (800, 470): ceiling meets the back wall at y 230, floor at y 640.
 */

import { type KeyboardEvent, useState } from 'react';

import { INK, SketchDefs } from '../drawing/sketch';

const WALL_TOP = 230;
const FLOOR_LINE = 640;

/** Reception desk: an ellipse seen from the front. Counter top and floor edge of the front. */
const DESK = { cx: 840, rx: 330, topY: 660, topRy: 62, bottomY: 830, bottomRy: 78 };

export default function Reception() {
    const [roomLightsOn, setRoomLightsOn] = useState(true);
    const [treeLightsOn, setTreeLightsOn] = useState(true);

    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="An office reception at night: a round reception desk with a box of Sugus under a large ring chandelier, two Christmas trees, a table with sample products, and a black office door with a badge reader and light switches on the dark back wall."
        >
            <SketchDefs />

            {/* Colour washes */}
            <g filter="url(#wash)" opacity={0.9}>
                <rect x={-3000} y={-4000} width={7600} height={4000 + WALL_TOP} fill="#dfe4e6" />
                <Skylights />
                <rect x={-3000} y={WALL_TOP} width={7600} height={FLOOR_LINE - WALL_TOP} fill="#c9bfb4" />
                <rect x={1040} y={WALL_TOP} width={3560} height={FLOOR_LINE - WALL_TOP} fill="#7d7168" />
                <rect x={-3000} y={FLOOR_LINE} width={7600} height={3000} fill="#d6d5d0" />
            </g>

            <g
                filter="url(#hand-drawn)"
                fill="none"
                stroke={INK}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <Trusses />
                <path d={`M -3000 ${WALL_TOP} L 4600 ${WALL_TOP}`} />
                <path d={`M -3000 ${FLOOR_LINE} L 4600 ${FLOOR_LINE}`} />
                <Gallery />
                <OfficeDoor />
                <BadgeReader />
                <WallSwitch
                    x={1066}
                    y={500}
                    on={roomLightsOn}
                    label="Light switch"
                    onToggle={() => setRoomLightsOn((on) => !on)}
                />
                <WallSwitch
                    x={1112}
                    y={500}
                    on={treeLightsOn}
                    label="Christmas tree lights switch"
                    onToggle={() => setTreeLightsOn((on) => !on)}
                />
                <PendantLamp x={380} y={240} on={roomLightsOn} />
                <PendantLamp x={1430} y={290} on={roomLightsOn} />
                <PendantLamp x={1220} y={250} on={roomLightsOn} small />
                <ChristmasTree tree={TREE_LEFT} />
                <ChristmasTree tree={TREE_RIGHT} />
                <Chandelier on={roomLightsOn} />
                <Desk />
                <FigTree />
                <Sofa />
                <ProductTable />
            </g>

            <ZuehlkeLogo />

            {/* Room lights off: darken everything; switches stay clickable through it */}
            <rect
                x={-3000}
                y={-4000}
                width={7600}
                height={7000}
                fill="#0b1030"
                opacity={roomLightsOn ? 0 : 0.82}
                pointerEvents="none"
                className="transition-opacity duration-300"
            />
            {/* Above the dark overlay, so the tree lights shine in the dark */}
            <TreeLightsGlow on={treeLightsOn} />
        </svg>
    );
}

/** Skylight strips in the roof, converging towards the vanishing point. */
function Skylights() {
    const strips = [
        [-400, -100, 426, 519],
        [300, 600, 644, 738],
        [1000, 1300, 862, 956],
        [1700, 2000, 1081, 1174],
    ];
    return (
        <g fill="#c4e1f2">
            {strips.map(([topLeft, topRight, bottomLeft, bottomRight]) => (
                <polygon
                    key={topLeft}
                    points={`${topLeft},-300 ${topRight},-300 ${bottomRight},${WALL_TOP} ${bottomLeft},${WALL_TOP}`}
                />
            ))}
        </g>
    );
}

/** Steel roof trusses: horizontal girders with a zigzag web between them. */
function Trusses() {
    const zigzag = Array.from({ length: 22 }, (_, i) => `${-200 + i * 90},${i % 2 === 0 ? 40 : 130}`).join(' L ');
    const zigzagBack = Array.from({ length: 22 }, (_, i) => `${-200 + i * 90},${i % 2 === 0 ? 150 : 205}`).join(' L ');
    return (
        <g strokeWidth={3}>
            <path d="M -3000 40 L 4600 40" strokeWidth={5} />
            <path d="M -3000 130 L 4600 130" strokeWidth={5} />
            <path d="M -3000 150 L 4600 150" />
            <path d="M -3000 205 L 4600 205" />
            <path d={`M ${zigzag}`} />
            <path d={`M ${zigzagBack}`} />
        </g>
    );
}

/** Open-plan office on the back left: mezzanine with a railing above wooden panels. */
function Gallery() {
    return (
        <g>
            {/* Mezzanine slab */}
            <rect x={160} y={410} width={840} height={22} fill="#3a3a40" />
            {/* Railing */}
            <path d="M 160 360 L 1000 360" />
            <g strokeWidth={2}>
                {Array.from({ length: 21 }, (_, i) => (
                    <path key={i} d={`M ${180 + i * 40} 360 L ${180 + i * 40} 410`} />
                ))}
            </g>
            {/* Wooden panels and a glimpse of desks below the mezzanine */}
            <rect x={160} y={432} width={840} height={FLOOR_LINE - 432} fill="#b98a5e" />
            <g strokeWidth={2}>
                {Array.from({ length: 13 }, (_, i) => (
                    <path key={i} d={`M ${220 + i * 60} 432 L ${220 + i * 60} ${FLOOR_LINE}`} />
                ))}
            </g>
            {/* Support column */}
            <rect x={1000} y={WALL_TOP} width={40} height={FLOOR_LINE - WALL_TOP} fill="#f3f1ec" />
        </g>
    );
}

/** Black office door on the dark right wall, the way into the offices. */
function OfficeDoor() {
    return (
        <g>
            <rect x={1230} y={400} width={170} height={FLOOR_LINE - 400} fill="#232326" />
            <path d="M 1315 400 L 1315 640" stroke="#4a4a50" strokeWidth={3} />
            <path d="M 1296 525 L 1296 545 M 1334 525 L 1334 545" stroke="#c9c9c9" strokeWidth={5} />
        </g>
    );
}

/** Badge reader beside the office door, red LED: locked. */
function BadgeReader() {
    return (
        <g>
            <rect x={1188} y={498} width={28} height={44} rx={4} fill="#3a3a40" />
            <circle cx={1202} cy={510} r={5} fill="#ff3b3b" stroke="none" />
            <rect x={1195} y={520} width={14} height={14} rx={2} fill="#6b6b73" strokeWidth={2} />
        </g>
    );
}

function PendantLamp({ x, y, on, small = false }: { x: number; y: number; on: boolean; small?: boolean }) {
    const r = small ? 26 : 42;
    return (
        <g>
            <path d={`M ${x} -100 L ${x} ${y - r * 0.6}`} strokeWidth={2} />
            <path
                d={`M ${x - r} ${y} Q ${x - r} ${y - r} ${x} ${y - r} Q ${x + r} ${y - r} ${x + r} ${y} Z`}
                fill="#3a3a40"
            />
            <ellipse cx={x} cy={y + 4} rx={r * 0.5} ry={r * 0.15} fill={on ? '#fff1b8' : '#6b6b73'} stroke="none" />
        </g>
    );
}

/** Fringe offsets along the chandelier's lower edge, so the bead curtain hangs unevenly. */
const FRINGE = [0, 22, 8, 30, 12, 26, 4, 34, 16, 28, 6, 24, 10, 32, 2];

/** Large ring chandelier with a bead-curtain fringe, hanging above the desk. */
function Chandelier({ on }: { on: boolean }) {
    const cx = 840;
    const rx = 310;
    const top = 130;
    const ry = 40;
    const height = 150;
    const step = (2 * rx) / FRINGE.length;
    const fringe = FRINGE.map((offset, i) => {
        const x0 = cx - rx + i * step;
        const mid = x0 + step / 2 - cx;
        const y = top + height + ry * Math.sqrt(Math.max(0, 1 - (mid / rx) ** 2)) + offset;
        return `L ${x0} ${y} L ${x0 + step} ${y}`;
    }).join(' ');
    return (
        <g>
            {/* Rods */}
            <g strokeWidth={2}>
                <path d={`M ${cx - 220} -100 L ${cx - 220} ${top + 10}`} />
                <path d={`M ${cx + 220} -100 L ${cx + 220} ${top + 10}`} />
            </g>
            {/* Glow */}
            {on && (
                <ellipse
                    cx={cx}
                    cy={top + height / 2 + 20}
                    rx={rx + 40}
                    ry={height}
                    fill="#fff6d6"
                    stroke="none"
                    filter="url(#soft-light)"
                    opacity={0.8}
                />
            )}
            {/* Curtain body */}
            <path d={`M ${cx - rx} ${top} ${fringe} L ${cx + rx} ${top} Z`} fill="#fffdf4" />
            <g strokeWidth={1.5} stroke="#c8c3b4">
                {Array.from({ length: 30 }, (_, i) => (
                    <path
                        key={i}
                        d={`M ${cx - rx + 10 + i * 20.5} ${top + 30} L ${cx - rx + 10 + i * 20.5} ${top + height}`}
                    />
                ))}
            </g>
            {/* Metal rim */}
            <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#f3f1ec" stroke="#8a8f96" strokeWidth={8} />
            <ellipse cx={cx} cy={top} rx={rx} ry={ry} />
        </g>
    );
}

/** Point on the desk's front curve; `t` runs from 0 (right end) to π (left end). */
function deskFront(t: number, y: number, ry: number) {
    return { x: DESK.cx + DESK.rx * Math.cos(t), y: y + ry * Math.sin(t) };
}

/** Vertical corrugation lines on the desk front, denser towards the sides like a real curve. */
const CORRUGATION = Array.from({ length: 40 }, (_, i) => ((i + 0.5) / 40) * Math.PI);

/** Round reception desk with everything on its counter. */
function Desk() {
    const { cx, rx, topY, topRy, bottomY, bottomRy } = DESK;
    const front = `M ${cx - rx} ${topY} A ${rx} ${topRy} 0 0 0 ${cx + rx} ${topY} L ${cx + rx} ${bottomY} A ${rx} ${bottomRy} 0 0 1 ${cx - rx} ${bottomY} Z`;
    return (
        <g>
            {/* Raised inner counter behind the front */}
            <rect x={640} y={590} width={420} height={70} fill="#f3f1ec" />
            {/* Counter top */}
            <ellipse cx={cx} cy={topY} rx={rx} ry={topRy} fill="#fbfaf5" />
            {/* Corrugated metal front */}
            <path d={front} fill="#a9adb2" />
            <g strokeWidth={2} stroke="#5d6167">
                {CORRUGATION.map((t) => {
                    const top = deskFront(t, topY, topRy);
                    const bottom = deskFront(t, bottomY, bottomRy);
                    return <path key={t} d={`M ${top.x} ${top.y + 6} L ${bottom.x} ${bottom.y - 4}`} />;
                })}
            </g>
            <path
                d={`M ${cx - rx} ${topY} A ${rx} ${topRy} 0 0 0 ${cx + rx} ${topY}`}
                strokeWidth={10}
                stroke="#fbfaf5"
            />
            <path d={`M ${cx - rx} ${topY} A ${rx} ${topRy} 0 0 0 ${cx + rx} ${topY}`} />
            <SugusBox />
            <ReceptionPc />
            <BadgeEncoder />
        </g>
    );
}

/** Monitor and keyboard on the right of the counter: the future agent-only reception PC. */
function ReceptionPc() {
    return (
        <g>
            <rect x={1000} y={548} width={96} height={62} rx={4} fill="#2b2d42" />
            <rect x={1008} y={556} width={80} height={46} rx={2} fill="#3d5a73" strokeWidth={2} />
            <path d="M 1048 610 L 1048 632 M 1030 634 L 1066 634" strokeWidth={5} />
            <path d="M 972 652 L 1052 652 L 1064 666 L 984 666 Z" fill="#d9d9cf" strokeWidth={3} />
        </g>
    );
}

/** Small badge encoder pad on the counter, next to the tray. */
function BadgeEncoder() {
    return (
        <g>
            <path d="M 566 650 L 618 646 L 624 660 L 570 665 Z" fill="#3a3a40" strokeWidth={3} />
            <circle cx={612} cy={652} r={3} fill="#ffb627" stroke="none" />
        </g>
    );
}

/** Leaf positions of the fig tree: x, y and rotation. */
const FIG_LEAVES = [
    [40, 200, -30],
    [110, 150, 20],
    [190, 210, 60],
    [70, 290, 10],
    [150, 300, -40],
    [240, 320, 30],
    [30, 390, -10],
    [120, 410, 50],
    [210, 440, -20],
    [60, 500, 30],
    [160, 520, -50],
    [250, 560, 20],
    [100, 600, -20],
    [200, 630, 40],
    [20, 560, 0],
    [280, 240, -60],
    [0, 300, 40],
    [300, 450, 10],
];

/** Large fig tree in a steel pot, left foreground. */
function FigTree() {
    return (
        <g>
            <path
                d="M 110 780 Q 120 560 150 300 M 130 560 Q 200 480 230 430 M 118 650 Q 60 560 50 480"
                strokeWidth={6}
            />
            {FIG_LEAVES.map(([x, y, rotation]) => (
                <ellipse
                    key={`${x}-${y}`}
                    cx={x}
                    cy={y}
                    rx={34}
                    ry={20}
                    transform={`rotate(${rotation} ${x} ${y})`}
                    fill="#4f7d4a"
                    strokeWidth={3}
                />
            ))}
            {/* Steel pot */}
            <path d="M 40 780 L 190 780 L 180 1000 L 50 1000 Z" fill="#b8b5ad" />
            <ellipse cx={115} cy={780} rx={75} ry={14} fill="#d8d5cd" />
        </g>
    );
}

/** Corner of a grey sofa in the bottom-left foreground. */
function Sofa() {
    return (
        <g>
            <path d="M -200 920 Q 120 900 300 930 L 320 1100 L -200 1100 Z" fill="#55585e" />
            <path d="M 80 935 L 90 1100" strokeWidth={3} />
        </g>
    );
}

/** Keyboard handler for SVG buttons: Enter and Space activate, like a native button. */
function activateOnEnterOrSpace(action: () => void) {
    return (event: KeyboardEvent<SVGGElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            action();
        }
    };
}

/** Clickable wall switch; `x`/`y` is the top-left corner of its 28×40 plate. */
function WallSwitch({
    x,
    y,
    on,
    label,
    onToggle,
}: {
    x: number;
    y: number;
    on: boolean;
    label: string;
    onToggle: () => void;
}) {
    return (
        <g
            role="button"
            tabIndex={0}
            aria-label={`${label} (${on ? 'on' : 'off'})`}
            aria-pressed={on}
            onClick={onToggle}
            onKeyDown={activateOnEnterOrSpace(onToggle)}
            className="group cursor-pointer outline-none"
        >
            {/* Focus highlight, shown only for keyboard focus */}
            <rect
                x={x - 10}
                y={y - 10}
                width={48}
                height={60}
                rx={8}
                stroke="#ffb627"
                strokeWidth={10}
                opacity={0}
                className="transition-opacity duration-150 group-focus-visible:opacity-90"
            />
            {/* Invisible hit area, a little larger than the plate */}
            <rect x={x - 10} y={y - 10} width={48} height={60} fill="none" stroke="none" pointerEvents="all" />
            <rect x={x} y={y} width={28} height={40} rx={3} fill="#fbfaf5" />
            <path
                d={on ? `M ${x + 14} ${y + 10} L ${x + 14} ${y + 20}` : `M ${x + 14} ${y + 20} L ${x + 14} ${y + 30}`}
                strokeWidth={5}
            />
        </g>
    );
}

type Tree = { cx: number; baseY: number; height: number; width: number };

const TREE_LEFT: Tree = { cx: 360, baseY: 730, height: 410, width: 280 };
const TREE_RIGHT: Tree = { cx: 1500, baseY: 700, height: 340, width: 200 };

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

/** Decorated Christmas tree: three tiers, purple and white baubles, fairy lights, silver presents. */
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
            {/* Unlit fairy-light bulbs; the glow is drawn above the dark overlay by TreeLightsGlow */}
            <g stroke="none" fill="#cfc59a">
                {treePoints(tree, 26, 0.5).map(({ x, y }) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r={3} />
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

/** Warm glow for both trees' fairy lights, drawn above the dark overlay. */
function TreeLightsGlow({ on }: { on: boolean }) {
    return (
        <g
            pointerEvents="none"
            filter="url(#neon-glow)"
            fill="#ffe9a8"
            opacity={on ? 1 : 0}
            className="transition-opacity duration-300"
        >
            {[TREE_LEFT, TREE_RIGHT].flatMap((tree) =>
                treePoints(tree, 26, 0.5).map(({ x, y }) => <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} />),
            )}
        </g>
    );
}

const SUGUS_COLOURS = ['#3a6fd8', '#f6c431', '#e8742c', '#c8324a', '#7a2a4a'];

/** Clear acrylic box full of Sugus on the front-left of the counter. */
function SugusBox() {
    const x = 680;
    const y = 665;
    const size = 56;
    return (
        <g>
            {/* Sweets: rows of small wrapped cubes, filled to about four fifths */}
            <g strokeWidth={1}>
                {Array.from({ length: 4 }, (_, row) =>
                    Array.from({ length: 6 }, (_cell, col) => (
                        <rect
                            key={`${row}-${col}`}
                            x={x + 2 + col * 9}
                            y={y + 12 + row * 10.5}
                            width={9}
                            height={10}
                            rx={1.5}
                            fill={SUGUS_COLOURS[(row * 7 + col * 3) % SUGUS_COLOURS.length]}
                        />
                    )),
                )}
            </g>
            {/* Acrylic box: front face and top edge */}
            <rect
                x={x}
                y={y}
                width={size}
                height={size}
                fill="#e6f2f8"
                fillOpacity={0.25}
                stroke="#7c95a6"
                strokeWidth={3}
            />
            <path
                d={`M ${x} ${y} L ${x + 10} ${y - 10} L ${x + size + 10} ${y - 10} L ${x + size} ${y} M ${x + size + 10} ${y - 10} L ${x + size + 10} ${y + size - 10} L ${x + size} ${y + size}`}
                stroke="#7c95a6"
                strokeWidth={3}
            />
        </g>
    );
}

/** Wooden showcase table with sample products from client projects, bottom-right foreground. */
function ProductTable() {
    return (
        <g>
            {/* Table: wooden top and front with a black frame */}
            <path d="M 1200 860 L 1540 860 L 1490 800 L 1240 800 Z" fill="#e0b47a" strokeWidth={6} />
            <rect x={1200} y={860} width={340} height={240} fill="#d9a868" strokeWidth={6} />
            <path d="M 1313 860 L 1313 1100 M 1426 860 L 1426 1100" strokeWidth={5} />
            {/* Yellow handheld device with black ends */}
            <rect x={1330} y={798} width={56} height={22} rx={3} fill="#f2c230" strokeWidth={3} />
            <path d="M 1330 801 L 1330 818 M 1386 801 L 1386 818" strokeWidth={7} />
            {/* Black-and-white device on a clear stand */}
            <path d="M 1255 838 L 1320 838 L 1305 806 L 1270 806 Z" fill="#dbeef6" fillOpacity={0.6} strokeWidth={2} />
            <rect
                x={1252}
                y={752}
                width={70}
                height={54}
                rx={14}
                fill={INK}
                stroke="#fbfaf5"
                strokeWidth={5}
                transform="rotate(-14 1287 779)"
            />
            <rect x={1252} y={752} width={70} height={54} rx={14} fill="none" transform="rotate(-14 1287 779)" />
            {/* Blue device with ears and a round white face */}
            <circle cx={1376} cy={792} r={7} fill="#3fb3c4" strokeWidth={3} />
            <circle cx={1414} cy={792} r={7} fill="#3fb3c4" strokeWidth={3} />
            <ellipse cx={1383} cy={840} rx={9} ry={5} fill="#3fb3c4" strokeWidth={3} />
            <ellipse cx={1407} cy={840} rx={9} ry={5} fill="#3fb3c4" strokeWidth={3} />
            <circle cx={1395} cy={814} r={25} fill="#3fb3c4" strokeWidth={3} />
            <circle cx={1395} cy={818} r={14} fill="#eeeeee" strokeWidth={2} />
            {/* Pink grinding wheel on a black stand */}
            <rect x={1440} y={838} width={64} height={9} fill={INK} />
            <ellipse cx={1472} cy={804} rx={34} ry={36} fill="#e58fc8" strokeWidth={3} />
            <ellipse cx={1480} cy={804} rx={13} ry={17} fill="#9c4f82" strokeWidth={2} />
            <path d="M 1446 784 Q 1442 804 1446 824 M 1454 776 Q 1449 804 1454 832" stroke="#b9629c" strokeWidth={2} />
        </g>
    );
}

/** Small square logo on the dark wall above the office door. */
function ZuehlkeLogo() {
    const x = 1275;
    const y = 270;
    const size = 80;
    return (
        <g>
            <rect x={x} y={y} width={size} height={size} fill="#9461a9" />
            <text
                x={x + size / 2}
                y={y + 46}
                textAnchor="middle"
                fontFamily="'Trebuchet MS', sans-serif"
                fontSize={22}
                fill="#ffffff"
            >
                zühlke
            </text>
            <text
                x={x + size / 2}
                y={y + 60}
                textAnchor="middle"
                fontFamily="'Trebuchet MS', sans-serif"
                fontSize={8.5}
                fill="#ffffff"
            >
                empowering ideas
            </text>
        </g>
    );
}
