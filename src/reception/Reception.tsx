/*
 * Reception — static design only, no game logic and not linked to the entry yet.
 * Based on the reception photo: round desk with a corrugated-metal front, a glowing ring
 * chandelier, steel roof trusses with skylights, plants and a dark wall with the office door.
 * Same hand-drawn style and 1600×1000 viewBox as the entry. One-point perspective with the
 * vanishing point at (800, 470): ceiling meets the back wall at y 230, floor at y 640.
 */

import { INK, SketchDefs } from '../drawing/sketch';

const WALL_TOP = 230;
const FLOOR_LINE = 640;

/** Reception desk: an ellipse seen from the front. Counter top and floor edge of the front. */
const DESK = { cx: 840, rx: 330, topY: 660, topRy: 62, bottomY: 830, bottomRy: 78 };

export default function Reception() {
    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="img"
            aria-label="An office reception at night: a round reception desk under a large ring chandelier, a black office door with a badge reader on the dark back wall, and plants."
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
                <PendantLamp x={380} y={300} />
                <PendantLamp x={1430} y={290} />
                <PendantLamp x={1220} y={250} small />
                <Chandelier />
                <Desk />
                <SmallPlant />
                <FigTree />
                <Sofa />
            </g>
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
            <rect x={1420} y={498} width={28} height={44} rx={4} fill="#3a3a40" />
            <circle cx={1434} cy={510} r={5} fill="#ff3b3b" stroke="none" />
            <rect x={1427} y={520} width={14} height={14} rx={2} fill="#6b6b73" strokeWidth={2} />
        </g>
    );
}

function PendantLamp({ x, y, small = false }: { x: number; y: number; small?: boolean }) {
    const r = small ? 26 : 42;
    return (
        <g>
            <path d={`M ${x} -100 L ${x} ${y - r * 0.6}`} strokeWidth={2} />
            <path
                d={`M ${x - r} ${y} Q ${x - r} ${y - r} ${x} ${y - r} Q ${x + r} ${y - r} ${x + r} ${y} Z`}
                fill="#3a3a40"
            />
            <ellipse cx={x} cy={y + 4} rx={r * 0.5} ry={r * 0.15} fill="#fff1b8" stroke="none" />
        </g>
    );
}

/** Fringe offsets along the chandelier's lower edge, so the bead curtain hangs unevenly. */
const FRINGE = [0, 22, 8, 30, 12, 26, 4, 34, 16, 28, 6, 24, 10, 32, 2];

/** Large ring chandelier with a bead-curtain fringe, hanging above the desk. */
function Chandelier() {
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
            {/* Low white wing on the left */}
            <path d="M 420 660 L 520 640 L 520 810 L 420 800 Z" fill="#f3f1ec" />
            <path d="M 420 660 L 420 640 L 520 622 L 520 640" fill="#fbfaf5" />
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
            <AdventWreath />
            <ReceptionPc />
            <BadgeTray />
            <BadgeEncoder />
        </g>
    );
}

/** White column with an Advent wreath and four candles, from the photo. */
function AdventWreath() {
    const candles = [
        { x: 784, h: 46 },
        { x: 812, h: 62 },
        { x: 846, h: 54 },
        { x: 874, h: 40 },
    ];
    return (
        <g>
            <rect x={760} y={540} width={150} height={60} fill="#fbfaf5" />
            {candles.map(({ x, h }) => (
                <g key={x}>
                    <rect x={x - 8} y={532 - h} width={16} height={h} fill="#fffdf4" strokeWidth={3} />
                    <path
                        d={`M ${x} ${526 - h} Q ${x + 6} ${516 - h} ${x} ${506 - h} Q ${x - 6} ${516 - h} ${x} ${526 - h}`}
                        fill="#ffc83d"
                        strokeWidth={2}
                    />
                </g>
            ))}
            <ellipse cx={830} cy={538} rx={78} ry={14} fill="#4f7d4a" />
            <g fill="#f3f1ec" strokeWidth={2}>
                <circle cx={772} cy={536} r={5} />
                <circle cx={828} cy={545} r={5} />
                <circle cx={884} cy={536} r={5} />
            </g>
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

/** Tray of guest badges with lanyards on the left wing. */
function BadgeTray() {
    return (
        <g>
            <path d="M 434 630 Q 450 600 470 628" stroke="#d64545" strokeWidth={3} />
            <path d="M 470 626 Q 488 598 504 622" stroke="#3a7bd5" strokeWidth={3} />
            <rect x={436} y={626} width={22} height={14} rx={2} fill="#ffffff" strokeWidth={2} />
            <rect x={472} y={620} width={22} height={14} rx={2} fill="#ffffff" strokeWidth={2} />
            <path d="M 428 642 L 512 626 L 512 634 L 428 650 Z" fill="#8a8f96" strokeWidth={3} />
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

/** Potted plant on the right, in front of the dark wall. */
function SmallPlant() {
    const leaves = [
        [1490, 600, -20],
        [1530, 620, 30],
        [1460, 640, -50],
        [1550, 660, 50],
        [1500, 650, 0],
        [1440, 680, -30],
        [1570, 700, 20],
        [1510, 690, 70],
    ];
    return (
        <g>
            {leaves.map(([x, y, rotation]) => (
                <ellipse
                    key={`${x}-${y}`}
                    cx={x}
                    cy={y}
                    rx={30}
                    ry={14}
                    transform={`rotate(${rotation} ${x} ${y})`}
                    fill="#5b8c52"
                    strokeWidth={3}
                />
            ))}
            <path d="M 1450 720 L 1560 720 L 1550 830 L 1460 830 Z" fill="#b8b5ad" />
            <ellipse cx={1505} cy={720} rx={55} ry={10} fill="#d8d5cd" />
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
