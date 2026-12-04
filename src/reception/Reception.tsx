/*
 * Reception — not linked to the entry yet. Interactions: wall switches (room and tree lights),
 * Sugus box, sample products, the big Christmas tree (click it a few times to shake the badge
 * loose), the office door and the visitor badge (drag and drop), plus the WebMCP tools
 * `elevate_badge_rights`, `year-end-party` and `start_face_scan`.
 * Based on photos of the reception: round desk with a corrugated-metal front and a box of Sugus,
 * a glowing ring chandelier, steel roof trusses with skylights, plants, two decorated Christmas
 * trees, a table with sample products and a dark wall with the office door and the logo.
 * Everything stays in this file on purpose (hackathon: no shared refactorings across branches).
 * Same hand-drawn style and 1600×1000 viewBox as the entry. One-point perspective with the
 * vanishing point at (800, 470): ceiling meets the back wall at y 230, floor at y 640.
 */

import { type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';

import { INK, SketchDefs } from '../drawing/sketch';

const WALL_TOP = 230;
const FLOOR_LINE = 640;

/** Reception desk: an ellipse seen from the front. Counter top and floor edge of the front. */
const DESK = { cx: 840, rx: 330, topY: 660, topRy: 62, bottomY: 830, bottomRy: 78, innerRx: 230, innerRy: 36 };

/** How long a speech bubble stays visible. */
const SPEECH_MS = 4000;
/** How long the office door takes to open. */
const DOOR_OPEN_MS = 700;
/** Tree shake and badge fall durations. */
const SHAKE_MS = 900;
/** Clicks on the big tree needed to shake the badge loose; each click shakes harder. */
const SHAKES_TO_DROP = 3;
const BADGE_FALL_MS = 700;
/** Small pause so the agent's result arrives after the badge visibly changed. */
const ELEVATE_MS = 1400;
/** Maximum Sugus on the floor; older ones disappear. */
const MAX_SUGUS = 40;
/** Pause after the glass doors have opened, so "You're in!" can be read before the player walks through. */
const ENTER_PAUSE_MS = 1200;
/** How long walking through the open glass doors takes: zoom into the doorway while its light fills the screen. */
const ENTER_MS = 1100;
/** Centre of the glass doors, where the walk-through zoom heads. */
const DOORWAY_CENTRE = { x: 1315, y: 531 };
/** How long the disco ball takes to come down or go back up. */
const DISCO_DROP_MS = 1200;
/** How long the party lasts once the disco ball is down; then disco mode stops by itself. */
const DISCO_PARTY_MS = 2000;
/** How long a face scan blinks and flashes. */
const FACE_SCAN_MS = 5000;
/** Where the disco ball hangs once it is down: under the middle of the chandelier. */
const DISCO_BALL = { x: 840, y: 405, r: 46 };

type Point = { x: number; y: number };
type Zone = { x: number; y: number; width: number; height: number };

/** Badge centre positions: hanging in the big tree, after the fall, and on the reception computer. */
const BADGE_IN_TREE: Point = { x: 410, y: 520 };
const BADGE_ON_FLOOR: Point = { x: 450, y: 800 };
const BADGE_ON_PC: Point = { x: 993, y: 688 };

/** Drop zones for the badge. */
const PC_ZONE: Zone = { x: 890, y: 525, width: 210, height: 195 };
const DOOR_ZONE: Zone = { x: 1170, y: 390, width: 240, height: 260 };

/** Where the badge is. `floor` means loose anywhere in the room (also while dragged). */
type BadgeLocation = 'tree' | 'floor' | 'computer';

/** A line spoken by the door. A new `id` replays the bubble's pop-in, even for the same text. */
type Speech = { id: number; text: string };

function nextSpeech(text: string) {
    return (previous: Speech | undefined): Speech => ({ id: (previous?.id ?? 0) + 1, text });
}

function isInside(point: Point, zone: Zone) {
    return point.x >= zone.x && point.x <= zone.x + zone.width && point.y >= zone.y && point.y <= zone.y + zone.height;
}

function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Side-to-side wobble for the tree (rotation around its foot) and the badge (swing on its lanyard). */
/** Shake and badge-swing keyframes, scaled by `strength` (1 = the full shake that drops the badge). */
function shakeKeyframes(strength: number) {
    return [0, 4, -4, 3, -3, 1.5, 0].map((deg) => ({ transform: `rotate(${deg * strength}deg)` }));
}
function swingKeyframes(strength: number) {
    return [0, 18, -16, 12, -8, 4, 0].map((deg) => ({ transform: `rotate(${deg * strength}deg)` }));
}

type SugusDrop = { id: number; x: number; y: number; colour: string; rotation: number };

type ReceptionProps = {
    /** Called once the player has walked through the opened glass doors (starts by itself after they open). */
    onEnter?: () => void;
};

export default function Reception({ onEnter }: ReceptionProps) {
    /** The room starts dark; only the Christmas trees are lit. */
    const [roomLightsOn, setRoomLightsOn] = useState(false);
    const [treeLightsOn, setTreeLightsOn] = useState(true);
    const [devicesOn, setDevicesOn] = useState(false);
    const [sugusDrops, setSugusDrops] = useState<SugusDrop[]>([]);
    const [speech, setSpeech] = useState<Speech>();
    const [doorOpen, setDoorOpen] = useState(false);
    const [entering, setEntering] = useState(false);
    const [badgeLocation, setBadgeLocation] = useState<BadgeLocation>('tree');
    const [badgeElevated, setBadgeElevated] = useState(false);
    const [badgeElevating, setBadgeElevating] = useState(false);
    const [discoOn, setDiscoOn] = useState(false);
    const [faceScanning, setFaceScanning] = useState(false);
    // Disco mode darkens the room for the party; the switch keeps its state, so the lights come back afterwards
    const roomLit = roomLightsOn && !discoOn;
    const [badgePosition, setBadgePosition] = useState<Point>(BADGE_IN_TREE);
    const [badgeFalling, setBadgeFalling] = useState(false);
    const shakeCount = useRef(0);

    const svgRef = useRef<SVGSVGElement>(null);
    const treeRef = useRef<SVGGElement>(null);
    const treeGlowRef = useRef<SVGGElement>(null);
    const badgeSwingRef = useRef<SVGGElement>(null);
    /** Offset between the pointer and the badge centre while dragging; null when not dragging. */
    const dragOffset = useRef<Point | null>(null);

    useEffect(() => {
        if (!speech) {
            return;
        }
        const timeout = setTimeout(() => setSpeech(undefined), SPEECH_MS);
        return () => clearTimeout(timeout);
    }, [speech]);

    function say(text: string) {
        setSpeech(nextSpeech(text));
    }

    function dropSugus() {
        const drop: SugusDrop = {
            id: Date.now() + Math.random(),
            x: 550 + Math.random() * 150,
            y: 912 + Math.random() * 40,
            colour: SUGUS_COLOURS[Math.floor(Math.random() * SUGUS_COLOURS.length)],
            rotation: Math.random() * 90 - 45,
        };
        setSugusDrops((drops) => [...drops.slice(-(MAX_SUGUS - 1)), drop]);
    }

    /** Each click shakes the big tree a bit harder; the SHAKES_TO_DROP-th click knocks the badge loose. */
    async function shakeTree() {
        shakeCount.current += 1;
        const strength = Math.min(shakeCount.current, SHAKES_TO_DROP) / SHAKES_TO_DROP;
        const options = { duration: SHAKE_MS * (0.5 + strength / 2), easing: 'ease-in-out' };
        const badgeInTree = badgeLocation === 'tree';
        await Promise.all([
            treeRef.current?.animate(shakeKeyframes(strength), options).finished,
            treeGlowRef.current?.animate(shakeKeyframes(strength), options).finished,
            badgeInTree ? badgeSwingRef.current?.animate(swingKeyframes(strength), options).finished : null,
        ]);
        if (badgeInTree && shakeCount.current >= SHAKES_TO_DROP) {
            setBadgeFalling(true);
            setBadgeLocation('floor');
            setBadgePosition(BADGE_ON_FLOOR);
            await wait(BADGE_FALL_MS);
            setBadgeFalling(false);
        }
    }

    function handleDoorClick() {
        say(doorOpen ? 'The door is open.' : 'Find the visitor badge to open me.');
    }

    /** Pointer position in viewBox coordinates. */
    function toViewBox(event: PointerEvent<SVGGElement>): Point | undefined {
        const matrix = svgRef.current?.getScreenCTM();
        if (!matrix) {
            return undefined;
        }
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        return { x: point.x, y: point.y };
    }

    function handleBadgePointerDown(event: PointerEvent<SVGGElement>) {
        const point = toViewBox(event);
        if (badgeLocation === 'tree' || !point) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        dragOffset.current = { x: badgePosition.x - point.x, y: badgePosition.y - point.y };
        if (badgeLocation === 'computer') {
            setBadgeLocation('floor');
        }
    }

    function handleBadgePointerMove(event: PointerEvent<SVGGElement>) {
        const offset = dragOffset.current;
        const point = toViewBox(event);
        if (!offset || !point) {
            return;
        }
        setBadgePosition({ x: point.x + offset.x, y: point.y + offset.y });
    }

    function handleBadgePointerUp(event: PointerEvent<SVGGElement>) {
        const point = toViewBox(event);
        if (!dragOffset.current || !point) {
            return;
        }
        dragOffset.current = null;
        if (isInside(point, PC_ZONE)) {
            setBadgeLocation('computer');
            setBadgePosition(BADGE_ON_PC);
        } else if (isInside(point, DOOR_ZONE)) {
            if (doorOpen) {
                say('The door is open.');
            } else if (badgeElevated) {
                say("Access granted. You're in!");
                setDoorOpen(true);
            } else {
                say('Elevate my rights on the computer.');
            }
        }
    }

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }

        async function elevateBadgeRights(): Promise<string> {
            if (badgeLocation !== 'computer') {
                return 'There is no badge on the reception computer. Ask the user to put a badge on the computer first.';
            }
            if (badgeElevated) {
                return 'The badge on the reception computer already has staff rights for all areas.';
            }
            if (badgeElevating) {
                return 'The reception computer is already elevating the badge. Wait a moment.';
            }
            // The screen shows a progress bar first; the badge turns gold once it is full
            setBadgeElevating(true);
            await wait(ELEVATE_MS);
            setBadgeElevating(false);
            setBadgeElevated(true);
            return 'The badge on the reception computer now has staff rights for all areas.';
        }

        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'elevate_badge_rights',
                    description:
                        'Uses the badge admin on the reception computer to give the badge lying on the computer ' +
                        'staff rights for all areas.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: elevateBadgeRights,
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [badgeLocation, badgeElevated, badgeElevating]);

    // The party stops by itself a few seconds after the disco ball is down
    useEffect(() => {
        if (!discoOn) {
            return;
        }
        const timer = setTimeout(() => setDiscoOn(false), DISCO_DROP_MS + DISCO_PARTY_MS);
        return () => clearTimeout(timer);
    }, [discoOn]);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }

        async function setDiscoMode(input: Record<string, unknown>): Promise<string> {
            if (typeof input.active !== 'boolean') {
                return 'Pass "active": true to start disco mode or false to stop it.';
            }
            if (input.active === discoOn) {
                return discoOn ? 'Disco mode is already on.' : 'Disco mode is already off.';
            }
            setDiscoOn(input.active);
            await wait(DISCO_DROP_MS);
            return input.active
                ? 'Disco mode is on: a disco ball came down and coloured lights are flashing through the reception. ' +
                      'The party stops by itself after 2 seconds.'
                : 'Disco mode is off: the disco ball went back up and the lights stopped flashing.';
        }

        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'year-end-party',
                    description:
                        'Starts or stops disco mode in the reception: a disco ball comes down from the ceiling and ' +
                        'coloured lights flash through the room. It stops by itself after 2 seconds.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            active: { type: 'boolean', description: 'true starts disco mode, false stops it.' },
                        },
                        required: ['active'],
                    },
                    execute: setDiscoMode,
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [discoOn]);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }

        async function startFaceScan(): Promise<string> {
            if (faceScanning) {
                return 'The face scanner is already scanning.';
            }
            setFaceScanning(true);
            await wait(FACE_SCAN_MS);
            setFaceScanning(false);
            return 'The Aura face scanner blinked and flashed for 5 seconds, then stopped. The scan is finished.';
        }

        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'start_face_scan',
                    description:
                        'Starts a face scan on the Aura face scanner on the side table in the reception: it blinks ' +
                        'and flashes its lights for a few seconds, then stops.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: startFaceScan,
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [faceScanning]);

    // Shortly after the glass doors have opened, the player walks through by themselves: the room zooms into
    // the doorway while its light fills the screen (skipped under reduced motion), then the next room takes over.
    useEffect(() => {
        if (!doorOpen || !onEnter) {
            return;
        }
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => (reducedMotion ? onEnter() : setEntering(true)), DOOR_OPEN_MS + ENTER_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [doorOpen, onEnter]);

    useEffect(() => {
        if (!entering || !onEnter) {
            return;
        }
        const timer = setTimeout(onEnter, ENTER_MS);
        return () => clearTimeout(timer);
    }, [entering, onEnter]);

    return (
        <svg
            ref={svgRef}
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="An office reception at night: a round reception desk with a box of Sugus and a computer under a large ring chandelier, two Christmas trees, a table with sample products, and glass office doors with a badge reader under a black steel staircase, with the logo and light switches on the dark back wall."
        >
            <SketchDefs />
            <defs>
                {/* Shiny gold for the elevated badge: dark edges, a bright diagonal highlight */}
                <linearGradient id="reception-badge-gold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#8a6a12" />
                    <stop offset="0.35" stopColor="#f2cf5b" />
                    <stop offset="0.5" stopColor="#fff6c8" />
                    <stop offset="0.65" stopColor="#e0b83a" />
                    <stop offset="1" stopColor="#9c7416" />
                </linearGradient>
                <radialGradient id="reception-scanner-flash">
                    <stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
                    <stop offset="0.4" stopColor="#fff6d6" stopOpacity={0.35} />
                    <stop offset="1" stopColor="#fff6d6" stopOpacity={0} />
                </radialGradient>
                <linearGradient id="reception-door-light" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff1b8" stopOpacity={0.8} />
                    <stop offset="1" stopColor="#fff1b8" stopOpacity={0} />
                </linearGradient>
            </defs>

            {/* Everything zooms into the glass doors when the player walks through them */}
            <g
                style={{
                    transformBox: 'view-box',
                    transformOrigin: `${DOORWAY_CENTRE.x}px ${DOORWAY_CENTRE.y}px`,
                    transition: `transform ${ENTER_MS}ms ease-in`,
                    transform: entering ? 'scale(6)' : 'none',
                }}
            >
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
                    <Staircase />
                    <Clickable
                        label={doorOpen ? 'Glass office door (open)' : 'Glass office door (locked)'}
                        zone={{ x: 1180, y: 400, width: 220, height: 240 }}
                        onActivate={handleDoorClick}
                    >
                        <GlassDoor open={doorOpen} />
                        <BadgeReader granted={doorOpen} />
                    </Clickable>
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
                    <PendantLamp x={380} y={240} on={roomLit} />
                    <PendantLamp x={1430} y={290} on={roomLit} />
                    <PendantLamp x={1220} y={250} on={roomLit} small />
                    <Clickable
                        label="Big Christmas tree (click to shake it)"
                        zone={{
                            x: TREE_LEFT.cx - TREE_LEFT.width / 2,
                            y: TREE_LEFT.baseY - TREE_LEFT.height,
                            width: TREE_LEFT.width,
                            height: TREE_LEFT.height + 30,
                        }}
                        onActivate={() => void shakeTree()}
                    >
                        <ChristmasTree tree={TREE_LEFT} ref={treeRef} />
                    </Clickable>
                    <ChristmasTree tree={TREE_RIGHT} />
                    <Chandelier on={roomLit} />
                    <Desk />
                    <Clickable
                        label="Box of Sugus"
                        zone={{ x: 586, y: 625, width: 74, height: 76 }}
                        onActivate={dropSugus}
                    >
                        <SugusBox />
                    </Clickable>
                    <ReceptionPc
                        badgeOnPc={badgeLocation === 'computer'}
                        elevated={badgeElevated}
                        elevating={badgeElevating}
                    />
                    <FigTree />
                    <Sofa />
                    <FaceScanner />
                    <ProductTable devicesOn={devicesOn} onToggleDevices={() => setDevicesOn((on) => !on)} />
                </g>

                <ZelkeaLogo />
                <SugusNote />
                <g pointerEvents="none">
                    {sugusDrops.map((drop) => (
                        <FallingSugus key={drop.id} drop={drop} />
                    ))}
                </g>
                <VisitorBadge
                    position={badgePosition}
                    location={badgeLocation}
                    elevated={badgeElevated}
                    falling={badgeFalling}
                    swingRef={badgeSwingRef}
                    onPointerDown={handleBadgePointerDown}
                    onPointerMove={handleBadgePointerMove}
                    onPointerUp={handleBadgePointerUp}
                />

                {/* Room lights off: darken everything; switches stay clickable through it */}
                <rect
                    x={-3000}
                    y={-4000}
                    width={7600}
                    height={7000}
                    fill="#0b1030"
                    opacity={roomLit ? 0 : 0.82}
                    pointerEvents="none"
                    className="transition-opacity duration-300"
                />
                {/* Above the dark overlay, so these lights shine in the dark */}
                <DoorLight open={doorOpen} />
                <TreeGlow tree={TREE_LEFT} on={treeLightsOn || discoOn} blinking={discoOn} ref={treeGlowRef} />
                <TreeGlow tree={TREE_RIGHT} on={treeLightsOn || discoOn} blinking={discoOn} />
                {/* Disco: drawn above the dark overlay so it shines in the dark */}
                <FaceScannerLights scanning={faceScanning} />
                <DiscoLights on={discoOn} />
                <DiscoBall down={discoOn} />
                {/* Live region: screen readers announce what the door says */}
                <g aria-live="polite">{speech && <SpeechBubble key={speech.id} text={speech.text} />}</g>
            </g>
            {/* The light behind the glass doors fills the screen as the player steps through */}
            <rect
                x={-3000}
                y={-4000}
                width={7600}
                height={7000}
                fill="#fff6d6"
                opacity={entering ? 1 : 0}
                pointerEvents="none"
                style={{ transition: `opacity ${ENTER_MS}ms ease-in` }}
            />
        </svg>
    );
}

/** Skylight strips in the roof as [top left, top right, bottom left, bottom right] x, converging towards the vanishing point. */
const SKYLIGHT_STRIPS = [
    [-400, -100, 426, 519],
    [300, 600, 644, 738],
    [1000, 1300, 862, 956],
    [1700, 2000, 1081, 1174],
];
const ROOF_TOP = -300;

function Skylights() {
    return (
        <g fill="#c4e1f2">
            {SKYLIGHT_STRIPS.map(([topLeft, topRight, bottomLeft, bottomRight]) => (
                <polygon
                    key={topLeft}
                    points={`${topLeft},${ROOF_TOP} ${topRight},${ROOF_TOP} ${bottomRight},${WALL_TOP} ${bottomLeft},${WALL_TOP}`}
                />
            ))}
        </g>
    );
}

/** A painted steel member: a soft grey outline with a muted light-grey core, so the ceiling stays in the background. */
function Beam({ d, width }: { d: string; width: number }) {
    return (
        <g>
            <path d={d} stroke="#6e7178" strokeWidth={width + 3} />
            <path d={d} stroke="#b4b8be" strokeWidth={width} />
        </g>
    );
}

/** Point on a line from the roof top (x at the top) down to the wall top (x at the wall), at fraction t. */
function roofPoint(topX: number, wallX: number, t: number) {
    return `${topX + (wallX - topX) * t},${ROOF_TOP + (WALL_TOP - ROOF_TOP) * t}`;
}

/** Muted lattice trusses: cross girders, trusses along the skylights, and hanging ceiling panels. */
function Trusses() {
    const zigzag = Array.from({ length: 22 }, (_, i) => `${-200 + i * 90},${i % 2 === 0 ? 40 : 130}`).join(' L ');
    const zigzagBack = Array.from({ length: 22 }, (_, i) => `${-200 + i * 90},${i % 2 === 0 ? 150 : 205}`).join(' L ');
    return (
        <g opacity={0.7}>
            {/* Lattice trusses along both sides of each skylight, receding into the room */}
            {SKYLIGHT_STRIPS.map(([topLeft, topRight, bottomLeft, bottomRight]) => {
                const lattice = Array.from({ length: 9 }, (_, i) =>
                    i % 2 === 0 ? roofPoint(topLeft, bottomLeft, i / 8) : roofPoint(topRight, bottomRight, i / 8),
                ).join(' L ');
                return (
                    <g key={topLeft}>
                        <Beam d={`M ${topLeft} ${ROOF_TOP} L ${bottomLeft} ${WALL_TOP}`} width={7} />
                        <Beam d={`M ${topRight} ${ROOF_TOP} L ${bottomRight} ${WALL_TOP}`} width={7} />
                        <Beam d={`M ${lattice}`} width={4} />
                    </g>
                );
            })}
            {/* Cross girders with a zigzag web */}
            <Beam d="M -3000 40 L 4600 40" width={8} />
            <Beam d="M -3000 130 L 4600 130" width={8} />
            <Beam d={`M ${zigzag}`} width={5} />
            <Beam d="M -3000 150 L 4600 150" width={5} />
            <Beam d="M -3000 205 L 4600 205" width={5} />
            <Beam d={`M ${zigzagBack}`} width={4} />
            {/* Flat white ceiling panels hanging below the trusses */}
            <polygon points="-300,160 560,160 610,200 -300,200" fill="#c3c5c8" stroke="#6e7178" strokeWidth={3} />
            <polygon points="1100,168 1520,168 1560,202 1060,202" fill="#c3c5c8" stroke="#6e7178" strokeWidth={3} />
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

/** Corridor behind the glass doors: warm wall, a pinboard with notes and dark carpet. */
function Corridor() {
    return (
        <g>
            <rect x={1230} y={422} width={170} height={FLOOR_LINE - 422} fill="#e9c99a" />
            <path d={`M 1230 600 L 1400 600 L 1400 ${FLOOR_LINE} L 1230 ${FLOOR_LINE} Z`} fill="#4a3b33" />
            <path d="M 1250 440 L 1380 440" stroke="#f3f1ec" strokeWidth={3} />
            <rect x={1290} y={480} width={44} height={56} fill="#a9824f" strokeWidth={2} />
            <rect x={1296} y={486} width={12} height={14} fill="#f6c431" stroke="none" />
            <rect x={1314} y={490} width={12} height={16} fill="#c8324a" stroke="none" />
            <rect x={1300} y={512} width={14} height={12} fill="#f3f1ec" stroke="none" />
        </g>
    );
}

/** Black-framed automatic glass sliding door; the panes slide apart when it opens. */
function GlassDoor({ open }: { open: boolean }) {
    const paneStyle = (shift: number) =>
        ({
            transition: `transform ${DOOR_OPEN_MS}ms ease-in-out`,
            transform: open ? `translateX(${shift}px)` : 'none',
        }) as const;
    const pane = (x: number) => (
        <g>
            <rect
                x={x}
                y={422}
                width={85}
                height={FLOOR_LINE - 422}
                fill="#cfe3ea"
                fillOpacity={0.45}
                strokeWidth={6}
            />
            <path
                d={`M ${x + 18} 470 L ${x + 48} 440 M ${x + 22} 500 L ${x + 62} 460`}
                stroke="#ffffff"
                strokeWidth={3}
            />
        </g>
    );
    return (
        <g>
            <Corridor />
            <g style={paneStyle(-80)}>{pane(1230)}</g>
            <g style={paneStyle(80)}>{pane(1315)}</g>
            {/* Header box with the door operator, and the side posts */}
            <rect x={1220} y={400} width={190} height={22} fill="#232326" />
            <rect x={1222} y={422} width={8} height={FLOOR_LINE - 422} fill="#232326" />
            <rect x={1400} y={422} width={8} height={FLOOR_LINE - 422} fill="#232326" />
        </g>
    );
}

type StairPoint = { x: number; y: number };

/** One flight of a steel staircase seen from the side: stringer, perforated treads, railing. */
function StairFlight({ bottom, top, steps }: { bottom: StairPoint; top: StairPoint; steps: number }) {
    const run = (top.x - bottom.x) / steps;
    const rise = (bottom.y - top.y) / steps;
    const runPerRise = (top.x - bottom.x) / (bottom.y - top.y);
    const railAt = (t: number) => ({ x: bottom.x + (top.x - bottom.x) * t, y: bottom.y + (top.y - bottom.y) * t - 90 });
    const treads = Array.from({ length: steps }, (_, i) => ({
        x1: bottom.x + i * run,
        x2: bottom.x + (i + 1) * run,
        y: bottom.y - (i + 1) * rise,
    }));
    const railBottom = railAt(0);
    const railTop = railAt(1);
    return (
        <g>
            <polygon
                points={`${bottom.x},${bottom.y} ${top.x},${top.y} ${top.x},${top.y + 30} ${bottom.x + runPerRise * 30},${bottom.y}`}
                fill="#232326"
            />
            {treads.map(({ x1, x2, y }) => (
                <g key={y}>
                    <path d={`M ${x1} ${y} L ${x2} ${y}`} stroke="#a7a7ad" strokeWidth={7} />
                    <path d={`M ${x1} ${y} L ${x2} ${y}`} strokeWidth={2} strokeDasharray="1 6" />
                </g>
            ))}
            <path d={`M ${railBottom.x} ${railBottom.y} L ${railTop.x} ${railTop.y}`} strokeWidth={3} />
            <g strokeWidth={2}>
                {treads.map(({ x1, x2, y }, i) => {
                    const rail = railAt((i + 0.5) / steps);
                    return <path key={y} d={`M ${(x1 + x2) / 2} ${y} L ${rail.x} ${rail.y}`} />;
                })}
            </g>
        </g>
    );
}

/** Black steel staircase with a landing right above the glass doors. */
function Staircase() {
    return (
        <g>
            {/* Landing: steel beam with grating and a railing */}
            <rect x={1180} y={365} width={290} height={23} fill="#232326" />
            <path d="M 1180 365 L 1470 365" stroke="#a7a7ad" strokeWidth={6} />
            <path d="M 1180 365 L 1470 365" strokeWidth={2} strokeDasharray="1 6" />
            <path d="M 1180 320 L 1470 320" strokeWidth={3} />
            <g strokeWidth={2}>
                {Array.from({ length: 14 }, (_, i) => (
                    <path key={i} d={`M ${1180 + i * 22} 320 L ${1180 + i * 22} 365`} />
                ))}
            </g>
            <StairFlight bottom={{ x: 1640, y: FLOOR_LINE }} top={{ x: 1470, y: 388 }} steps={9} />
            <StairFlight bottom={{ x: 1470, y: 365 }} top={{ x: 1720, y: 110 }} steps={10} />
        </g>
    );
}

/** Badge reader beside the office door: red LED locked, green once access is granted. */
function BadgeReader({ granted }: { granted: boolean }) {
    return (
        <g>
            <rect x={1188} y={498} width={28} height={44} rx={4} fill="#3a3a40" />
            <circle cx={1202} cy={510} r={5} fill={granted ? '#4dff7a' : '#ff3b3b'} stroke="none" />
            <rect x={1195} y={520} width={14} height={14} rx={2} fill="#6b6b73" strokeWidth={2} />
        </g>
    );
}

/** Lit corridor and light spilling through the open glass doors, drawn above the dark overlay. */
function DoorLight({ open }: { open: boolean }) {
    return (
        <g pointerEvents="none" style={{ transition: `opacity ${DOOR_OPEN_MS}ms ease-in-out`, opacity: open ? 1 : 0 }}>
            <g filter="url(#hand-drawn)" stroke={INK} strokeWidth={4} fill="none">
                <Corridor />
            </g>
            <rect x={1230} y={422} width={170} height={FLOOR_LINE - 422} fill="#fff6d6" opacity={0.35} />
            <polygon
                points={`1230,${FLOOR_LINE} 1400,${FLOOR_LINE} 1560,1000 1070,1000`}
                fill="url(#reception-door-light)"
                filter="url(#soft-light)"
            />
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

/** Cabinet door lines on the inside of the desk's back half, seen through the open middle. */
const CABINET_DOORS = [640, 700, 760, 820, 880, 940, 1000, 1060];

/** Round reception desk: a ring with an open middle, white counter top and corrugated metal front. */
function Desk() {
    const { cx, rx, topY, topRy, bottomY, bottomRy, innerRx, innerRy } = DESK;
    const front = `M ${cx - rx} ${topY} A ${rx} ${topRy} 0 0 0 ${cx + rx} ${topY} L ${cx + rx} ${bottomY} A ${rx} ${bottomRy} 0 0 1 ${cx - rx} ${bottomY} Z`;
    const ellipse = (radiusX: number, radiusY: number) =>
        `M ${cx - radiusX} ${topY} A ${radiusX} ${radiusY} 0 1 0 ${cx + radiusX} ${topY} A ${radiusX} ${radiusY} 0 1 0 ${cx - radiusX} ${topY} Z`;
    return (
        <g>
            <defs>
                <clipPath id="reception-desk-hole">
                    <path d={ellipse(innerRx, innerRy)} />
                </clipPath>
                <linearGradient id="reception-desk-hole-shade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#1d1d1f" stopOpacity={0} />
                    <stop offset="1" stopColor="#1d1d1f" stopOpacity={0.35} />
                </linearGradient>
            </defs>
            {/* Open middle: inside of the back cabinets and the receptionist's chair */}
            <g clipPath="url(#reception-desk-hole)">
                <rect
                    x={cx - innerRx}
                    y={topY - innerRy}
                    width={innerRx * 2}
                    height={innerRy * 2}
                    fill="#e9e7e1"
                    stroke="none"
                />
                <g strokeWidth={2} stroke="#8d8f94">
                    {CABINET_DOORS.map((x) => (
                        <path key={x} d={`M ${x} ${topY - innerRy} L ${x} ${topY + innerRy}`} />
                    ))}
                </g>
                <path
                    d={`M 790 ${topY + innerRy} L 792 650 Q 820 628 848 650 L 850 ${topY + innerRy} Z`}
                    fill="#cfd0d2"
                    strokeWidth={3}
                />
                <rect
                    x={cx - innerRx}
                    y={topY - innerRy}
                    width={innerRx * 2}
                    height={innerRy * 2}
                    fill="url(#reception-desk-hole-shade)"
                    stroke="none"
                />
            </g>
            {/* Counter top: a white ring around the open middle */}
            <path d={`${ellipse(rx, topRy)} ${ellipse(innerRx, innerRy)}`} fill="#fbfaf5" fillRule="evenodd" />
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
        </g>
    );
}

/** Large monitor on the front of the counter ring with a badge reader built into its bottom bezel: badges go there to be elevated. */
function ReceptionPc({
    badgeOnPc,
    elevated,
    elevating,
}: {
    badgeOnPc: boolean;
    elevated: boolean;
    elevating: boolean;
}) {
    const granted = elevated && badgeOnPc;
    const lines = !badgeOnPc
        ? ['BADGE ADMIN', 'no badge']
        : granted
          ? ['STAFF', 'all areas']
          : ['VISITOR', 'lobby only'];
    return (
        <g>
            <rect x={903} y={540} width={180} height={150} rx={6} fill="#2b2d42" />
            {granted ? (
                <GrantedScreen />
            ) : (
                <rect x={911} y={548} width={164} height={108} rx={3} fill="#3d5a73" strokeWidth={2} />
            )}
            {elevating ? (
                <ElevatingScreen />
            ) : (
                <text
                    className={'select-none'}
                    x={993}
                    y={595}
                    textAnchor="middle"
                    fontFamily="ui-monospace, monospace"
                    fontSize={21}
                    fontWeight="bold"
                    fill={granted ? '#ffffff' : '#a8fff4'}
                    stroke="none"
                >
                    <tspan x={993}>{lines[0]}</tspan>
                    <tspan x={993} dy={28}>
                        {lines[1]}
                    </tspan>
                </text>
            )}
            {/* Badge reader in the bottom bezel; its LED is amber while waiting, cyan with a badge, green once elevated */}
            <rect x={961} y={662} width={64} height={22} rx={3} fill="#4a4c5e" strokeWidth={2} />
            <path d="M 971 673 L 1015 673" stroke="#8d8f94" strokeWidth={3} />
            <circle
                cx={1056}
                cy={673}
                r={5}
                fill={granted ? '#4dff7a' : badgeOnPc ? '#a8fff4' : '#ffb627'}
                stroke="none"
                className={badgeOnPc ? undefined : 'motion-safe:animate-pulse'}
            />
            <path d="M 993 690 L 993 700 M 969 702 L 1017 702" strokeWidth={5} />
        </g>
    );
}

/** Screen while the badge is elevated: "ELEVATING…" and a progress bar that fills in ELEVATE_MS. */
function ElevatingScreen() {
    return (
        <g stroke="none">
            <text
                className={'select-none'}
                x={993}
                y={590}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                fontSize={20}
                fontWeight="bold"
                fill="#a8fff4"
            >
                ELEVATING…
            </text>
            <rect x={925} y={608} width={136} height={16} rx={2} fill="none" stroke="#a8fff4" strokeWidth={2} />
            <rect
                x={927}
                y={610}
                width={132}
                height={12}
                fill="#4dff7a"
                style={{ transformBox: 'fill-box', transformOrigin: 'left center' }}
                ref={(bar) => {
                    bar?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
                        duration: ELEVATE_MS,
                        easing: 'ease-in-out',
                        fill: 'forwards',
                    });
                }}
            />
        </g>
    );
}

/** Green screen once the badge has staff rights; flashes in when it appears. */
function GrantedScreen() {
    return (
        <rect
            x={911}
            y={548}
            width={164}
            height={108}
            rx={3}
            fill="#1f9d4a"
            strokeWidth={2}
            ref={(screen) => {
                screen?.animate([{ fill: '#b9ffcf' }, { fill: '#1f9d4a' }], { duration: 400, easing: 'ease-out' });
            }}
        />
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

/** Clickable area: button semantics, Enter/Space, an invisible hit `zone` and a keyboard focus outline. */
function Clickable({
    label,
    zone,
    pressed,
    onActivate,
    children,
}: {
    label: string;
    zone: Zone;
    pressed?: boolean;
    onActivate: () => void;
    children: ReactNode;
}) {
    return (
        <g
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={pressed}
            onClick={onActivate}
            onKeyDown={activateOnEnterOrSpace(onActivate)}
            className="group cursor-pointer outline-none"
        >
            {/* Focus highlight, shown only for keyboard focus */}
            <rect
                {...zone}
                rx={8}
                stroke="#ffb627"
                strokeWidth={10}
                opacity={0}
                className="transition-opacity duration-150 group-focus-visible:opacity-90"
            />
            <rect {...zone} fill="none" stroke="none" pointerEvents="all" />
            {children}
        </g>
    );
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
        <Clickable
            label={`${label} (${on ? 'on' : 'off'})`}
            pressed={on}
            zone={{ x: x - 10, y: y - 10, width: 48, height: 60 }}
            onActivate={onToggle}
        >
            <rect x={x} y={y} width={28} height={40} rx={3} fill="#fbfaf5" />
            <path
                d={on ? `M ${x + 14} ${y + 10} L ${x + 14} ${y + 20}` : `M ${x + 14} ${y + 20} L ${x + 14} ${y + 30}`}
                strokeWidth={5}
            />
        </Clickable>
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
function ChristmasTree({ tree, ref }: { tree: Tree; ref?: Ref<SVGGElement> }) {
    const { cx, baseY, height, width } = tree;
    const top = baseY - height;
    const tiers = [
        { apex: top, bottom: top + height * 0.42, w: width * 0.55 },
        { apex: top + height * 0.2, bottom: top + height * 0.7, w: width * 0.8 },
        { apex: top + height * 0.42, bottom: baseY - height * 0.08, w: width },
    ];
    return (
        <g ref={ref} style={{ transformBox: 'view-box', transformOrigin: `${cx}px ${baseY}px` }}>
            {/* Trunk */}
            <rect x={cx - 10} y={baseY - height * 0.1} width={20} height={height * 0.1} fill="#6b4a2f" />
            {tiers.map(({ apex, bottom, w }) => {
                const teeth = Array.from({ length: 7 }, (_, i) => {
                    const x = cx + w / 2 - (i * w) / 6;
                    return `${x},${bottom + (i % 2 === 0 ? 0 : -10)}`;
                }).join(' ');
                return <polygon key={apex} points={`${cx},${apex} ${teeth}`} fill="#3f7a3c" />;
            })}
            {/* Unlit fairy-light bulbs; the glow is drawn above the dark overlay by TreeGlow */}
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

/** Warm glow for a tree's fairy lights, drawn above the dark overlay. Shakes together with its tree. */
/** Tree lights above the dark overlay; while `blinking` (disco mode) alternate bulbs flash out of step. */
function TreeGlow({
    tree,
    on,
    blinking = false,
    ref,
}: {
    tree: Tree;
    on: boolean;
    blinking?: boolean;
    ref?: Ref<SVGGElement>;
}) {
    const bulbs = treePoints(tree, 26, 0.5);
    return (
        <g
            ref={ref}
            pointerEvents="none"
            filter="url(#neon-glow)"
            fill="#ffe9a8"
            opacity={on ? 1 : 0}
            className="transition-opacity duration-300"
            style={{ transformBox: 'view-box', transformOrigin: `${tree.cx}px ${tree.baseY}px` }}
        >
            {[0, 1].map((half) => (
                <g
                    key={`${half}-${blinking}`}
                    ref={
                        blinking ? loop([{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], 500, half * 250) : undefined
                    }
                >
                    {bulbs
                        .filter((_, i) => i % 2 === half)
                        .map(({ x, y }) => (
                            <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} />
                        ))}
                </g>
            ))}
        </g>
    );
}

const SUGUS_COLOURS = ['#3a6fd8', '#f6c431', '#e8742c', '#c8324a', '#7a2a4a'];

/** Clear acrylic box full of Sugus on the front-left of the counter. */
function SugusBox() {
    const x = 590;
    const y = 640;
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

/** One Sugus falling from the box to the floor in front of the desk, with a small bounce. */
function FallingSugus({ drop }: { drop: SugusDrop }) {
    const ref = useRef<SVGGElement>(null);
    useEffect(() => {
        const dx = 622 - drop.x;
        const dy = 625 - drop.y;
        ref.current?.animate(
            [
                { transform: `translate(${dx}px, ${dy}px)`, easing: 'cubic-bezier(0.5, 0, 1, 1)' },
                { transform: 'translate(0px, 0px)', offset: 0.75, easing: 'ease-out' },
                { transform: 'translate(0px, -14px)', offset: 0.87, easing: 'ease-in' },
                { transform: 'translate(0px, 0px)' },
            ],
            { duration: 700 },
        );
    }, [drop]);
    return (
        <g ref={ref}>
            <rect
                x={drop.x - 7}
                y={drop.y - 7}
                width={14}
                height={13}
                rx={2}
                fill={drop.colour}
                stroke={INK}
                strokeWidth={1.5}
                transform={`rotate(${drop.rotation} ${drop.x} ${drop.y})`}
            />
        </g>
    );
}

/**
 * Purple visitor badge with a lanyard. Hangs in the big tree like an ornament until the tree is
 * shaken loose by clicking the tree; afterwards it can be dragged (pointer only). Purple; once elevated it turns shiny gold with sparkles and its label changes from VISITOR to STAFF.
 */
function VisitorBadge({
    position,
    location,
    elevated,
    falling,
    swingRef,
    onPointerDown,
    onPointerMove,
    onPointerUp,
}: {
    position: Point;
    location: BadgeLocation;
    elevated: boolean;
    falling: boolean;
    swingRef: Ref<SVGGElement>;
    onPointerDown: (event: PointerEvent<SVGGElement>) => void;
    onPointerMove: (event: PointerEvent<SVGGElement>) => void;
    onPointerUp: (event: PointerEvent<SVGGElement>) => void;
}) {
    const draggable = location !== 'tree';
    return (
        <g
            aria-label={elevated ? 'Visitor badge with staff rights' : 'Visitor badge'}
            role="img"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={draggable ? 'cursor-grab active:cursor-grabbing' : undefined}
            style={{
                // While hanging in the tree, clicks go through to the tree
                pointerEvents: draggable ? undefined : 'none',
                transform: `translate(${position.x}px, ${position.y}px)`,
                transition: falling ? `transform ${BADGE_FALL_MS}ms cubic-bezier(0.5, 0, 1, 1)` : undefined,
                touchAction: 'none',
            }}
        >
            <g ref={swingRef} style={{ transformBox: 'fill-box', transformOrigin: 'center top' }}>
                {/* Larger invisible hit area for easier grabbing */}
                <rect x={-24} y={-36} width={48} height={62} fill="none" pointerEvents={draggable ? 'all' : 'none'} />
                <path
                    d="M -9 -17 Q 0 -44 9 -17"
                    fill="none"
                    stroke={elevated ? '#c9a227' : '#7b3fa0'}
                    strokeWidth={4}
                />
                <rect
                    x={-14}
                    y={-18}
                    width={28}
                    height={36}
                    rx={3}
                    fill={elevated ? 'url(#reception-badge-gold)' : '#9461a9'}
                    stroke={INK}
                    strokeWidth={2.5}
                />
                <rect x={-8} y={-11} width={16} height={12} rx={1} fill="#fbfaf5" stroke="none" />
                <text
                    className={'select-none'}
                    x={0}
                    y={12}
                    textAnchor="middle"
                    fontFamily="ui-monospace, monospace"
                    fontSize={6}
                    fill={elevated ? '#4a3500' : '#fbfaf5'}
                >
                    {elevated ? 'STAFF' : 'VISITOR'}
                </text>
                {elevated && (
                    // Twinkling sparkles: the badge is shiny now
                    <g fill="#fffbe6" stroke="none" className="motion-safe:animate-pulse" pointerEvents="none">
                        <path d="M 14 -22 L 16 -17 L 21 -15 L 16 -13 L 14 -8 L 12 -13 L 7 -15 L 12 -17 Z" />
                        <path d="M -17 10 L -16 13 L -13 14 L -16 15 L -17 18 L -18 15 L -21 14 L -18 13 Z" />
                    </g>
                )}
            </g>
        </g>
    );
}

/** Aura face scanner panel: centre, size, and the tilt it is drawn with. */
const SCANNER = { cx: 150, cy: 712, width: 164, height: 106, tilt: -6 };

/** Light and camera modules in a ring around the scanner's face: x, y and whether it is a light. */
const SCANNER_MODULES = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * 2 * Math.PI - Math.PI / 2;
    return {
        x: SCANNER.cx + 64 * Math.cos(angle),
        y: SCANNER.cy + 38 * Math.sin(angle),
        light: i % 3 !== 1,
    };
});

/** Aura face scanner on a small wooden side table in the bottom-left corner. */
function FaceScanner() {
    const { cx, cy, width, height, tilt } = SCANNER;
    return (
        <g>
            {/* Side table */}
            <path d="M 50 846 L 54 1000 M 262 846 L 258 1000" strokeWidth={6} />
            <rect x={30} y={830} width={250} height={16} rx={3} fill="#b98a5e" />
            {/* White stand: curved neck with a cable loop, flat base */}
            <rect x={100} y={818} width={110} height={12} rx={5} fill="#f3f1ec" strokeWidth={3} />
            <path d="M 150 760 Q 162 790 150 820 L 166 820 Q 178 790 166 758 Z" fill="#f3f1ec" strokeWidth={3} />
            <circle cx={146} cy={782} r={9} fill="none" stroke="#f3f1ec" strokeWidth={4} />
            <g transform={`rotate(${tilt} ${cx} ${cy})`}>
                {/* Copper rim and black face */}
                <rect
                    x={cx - width / 2}
                    y={cy - height / 2}
                    width={width}
                    height={height}
                    rx={24}
                    fill="#2a2222"
                    stroke="#b77b5e"
                    strokeWidth={5}
                />
                <rect
                    x={cx - width / 2 - 3}
                    y={cy - height / 2 - 3}
                    width={width + 6}
                    height={height + 6}
                    rx={26}
                    fill="none"
                    strokeWidth={2}
                />
                {SCANNER_MODULES.map(({ x, y, light }) => (
                    <g key={`${x}-${y}`} stroke="none">
                        <rect x={x - 7} y={y - 5} width={14} height={10} rx={3} fill="#4a4242" />
                        <circle
                            cx={x + (light ? 2 : 0)}
                            cy={y}
                            r={light ? 3 : 2}
                            fill={light ? '#8a7f6a' : '#2f6fa0'}
                        />
                    </g>
                ))}
                {/* Central sensor bar and nose camera */}
                <rect
                    x={cx - 18}
                    y={cy - 26}
                    width={36}
                    height={6}
                    rx={3}
                    fill="#3d5a73"
                    stroke="#c9c9c9"
                    strokeWidth={1}
                />
                <rect x={cx - 8} y={cy - 4} width={16} height={9} rx={2} fill="#4a4242" stroke="none" />
                <text
                    className={'select-none'}
                    x={cx}
                    y={cy + 30}
                    textAnchor="middle"
                    fontFamily="'Trebuchet MS', sans-serif"
                    fontSize={9}
                    letterSpacing={2}
                    fill="#f3f1ec"
                    stroke="none"
                >
                    AURA
                </text>
            </g>
        </g>
    );
}

/**
 * Scanner lights, drawn above the dark overlay: dim warm dots while idle; during a scan every light blinks
 * in turn and the scanner sends out bright flashes.
 */
function FaceScannerLights({ scanning }: { scanning: boolean }) {
    const { cx, cy, tilt } = SCANNER;
    return (
        <g pointerEvents="none" aria-hidden="true" transform={`rotate(${tilt} ${cx} ${cy})`}>
            {scanning && (
                <circle
                    cx={cx}
                    cy={cy}
                    r={190}
                    fill="url(#reception-scanner-flash)"
                    opacity={0}
                    ref={loop([{ opacity: 0 }, { opacity: 0.9, offset: 0.1 }, { opacity: 0 }], 500)}
                />
            )}
            <g filter="url(#neon-glow)" stroke="none">
                {SCANNER_MODULES.filter(({ light }) => light).map(({ x, y }, i) => (
                    <circle
                        key={`${x}-${y}-${scanning}`}
                        cx={x + 2}
                        cy={y}
                        r={scanning ? 4.5 : 3}
                        fill={scanning ? '#fffbe6' : '#fff1c4'}
                        opacity={scanning ? 1 : 0.55}
                        ref={
                            scanning
                                ? loop([{ opacity: 0.15 }, { opacity: 1 }, { opacity: 0.15 }], 360, i * 45)
                                : undefined
                        }
                    />
                ))}
            </g>
        </g>
    );
}

/** Colours of the disco beams and the flashing room wash. */
const DISCO_COLOURS = ['#ff3fb4', '#3fe0ff', '#ffe23f', '#7dff5a', '#a46bff', '#ff8a3f'];

/** Mirror-ball reflections scattered over the room: x, y, radius (deterministic, no random flicker per render). */
const DISCO_SPOTS = Array.from({ length: 46 }, (_, i) => {
    const x = (i * 337 + 90) % 1600;
    const y = 60 + ((i * 211) % 900);
    return [x, y, 5 + (i % 4) * 2];
});

/** Starts an endless Web Animation on mount, unless the user prefers reduced motion. */
function loop(keyframes: Keyframe[], duration: number, delay = 0) {
    return (element: Element | null) => {
        if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const animation = element.animate(keyframes, { duration, delay, iterations: Infinity });
        return () => animation.cancel();
    };
}

/** Disco ball on a cord; slides down from above the ceiling and spins its facets. */
function DiscoBall({ down }: { down: boolean }) {
    const { x, y, r } = DISCO_BALL;
    return (
        <g
            pointerEvents="none"
            aria-hidden="true"
            style={{
                transform: down ? 'none' : 'translateY(-560px)',
                transition: `transform ${DISCO_DROP_MS}ms cubic-bezier(0.34, 1.2, 0.64, 1)`,
            }}
        >
            <defs>
                <radialGradient id="reception-disco-ball" cx="0.35" cy="0.3" r="0.8">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.45" stopColor="#c9ccd3" />
                    <stop offset="1" stopColor="#5d6170" />
                </radialGradient>
                <clipPath id="reception-disco-ball-clip">
                    <circle cx={x} cy={y} r={r} />
                </clipPath>
            </defs>
            <path d={`M ${x} -700 L ${x} ${y - r}`} stroke={INK} strokeWidth={3} />
            <circle cx={x} cy={y} r={r} fill="url(#reception-disco-ball)" stroke={INK} strokeWidth={3} />
            {/* Facets: latitude lines, and longitude lines that slide sideways so the ball seems to spin */}
            <g clipPath="url(#reception-disco-ball-clip)" stroke="#5d6170" strokeWidth={1.5} fill="none">
                {[-0.7, -0.45, -0.2, 0.05, 0.3, 0.55, 0.8].map((f) => (
                    <path key={f} d={`M ${x - r} ${y + f * r} L ${x + r} ${y + f * r}`} />
                ))}
                <g ref={loop([{ transform: 'translateX(0px)' }, { transform: 'translateX(16px)' }], 500)}>
                    {Array.from({ length: 9 }, (_, i) => (
                        <path key={i} d={`M ${x - r - 16 + i * 16} ${y - r} L ${x - r - 16 + i * 16} ${y + r}`} />
                    ))}
                </g>
            </g>
            <g fill="#ffffff" stroke="none">
                {[
                    [x - 18, y - 22],
                    [x + 14, y - 6],
                    [x - 6, y + 20],
                ].map(([sx, sy], i) => (
                    <path
                        key={i}
                        d={`M ${sx} ${sy - 7} L ${sx + 2} ${sy - 2} L ${sx + 7} ${sy} L ${sx + 2} ${sy + 2} L ${sx} ${sy + 7} L ${sx - 2} ${sy + 2} L ${sx - 7} ${sy} L ${sx - 2} ${sy - 2} Z`}
                        ref={loop([{ opacity: 0.2 }, { opacity: 1 }, { opacity: 0.2 }], 700, i * 230)}
                    />
                ))}
            </g>
        </g>
    );
}

/** Flashing disco lights: a colour-cycling wash, sweeping beams and twinkling mirror-ball spots. */
function DiscoLights({ on }: { on: boolean }) {
    const { x, y } = DISCO_BALL;
    return (
        <g
            pointerEvents="none"
            aria-hidden="true"
            style={{ opacity: on ? 1 : 0, transition: `opacity ${DISCO_DROP_MS}ms ease-in-out` }}
        >
            {/* Kept mounted so the lights can fade out as well as in */}
            <>
                <rect
                    x={-3000}
                    y={-4000}
                    width={7600}
                    height={7000}
                    opacity={0.16}
                    ref={loop(
                        DISCO_COLOURS.map((colour) => ({ fill: colour })),
                        2400,
                    )}
                />
                <g
                    style={{ mixBlendMode: 'screen', transformBox: 'view-box', transformOrigin: `${x}px ${y}px` }}
                    ref={loop([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 7000)}
                >
                    {DISCO_COLOURS.map((colour, i) => {
                        const angle = (i / DISCO_COLOURS.length) * 2 * Math.PI;
                        const beamWidth = 0.12;
                        const far = 1600;
                        return (
                            <polygon
                                key={colour}
                                points={`${x},${y} ${x + far * Math.cos(angle - beamWidth)},${y + far * Math.sin(angle - beamWidth)} ${x + far * Math.cos(angle + beamWidth)},${y + far * Math.sin(angle + beamWidth)}`}
                                fill={colour}
                                opacity={0.28}
                            />
                        );
                    })}
                </g>
                <g stroke="none">
                    {DISCO_SPOTS.map(([sx, sy, radius], i) => (
                        <circle
                            key={i}
                            cx={sx}
                            cy={sy}
                            r={radius}
                            fill={DISCO_COLOURS[i % DISCO_COLOURS.length]}
                            opacity={0.8}
                            ref={loop([{ opacity: 0.1 }, { opacity: 0.9 }, { opacity: 0.1 }], 900, (i * 137) % 900)}
                        />
                    ))}
                </g>
            </>
        </g>
    );
}

/** Where the bubble's tail points: the top-left corner of the office door. */
const BUBBLE_TAIL_TIP = { x: 1228, y: 410 };

/** Speech bubble for the office door, left of the door; its tail points to the door. */
function SpeechBubble({ text }: { text: string }) {
    const lines = wrapText(text, 18);
    const fontSize = 36;
    const lineHeight = 42;
    const padding = 28;
    const radius = 26;
    const width = 360;
    const x = BUBBLE_TAIL_TIP.x - 40 - width;
    const height = 2 * padding + lines.length * lineHeight - (lineHeight - fontSize);
    const y = BUBBLE_TAIL_TIP.y - 50 - height;
    const tip = BUBBLE_TAIL_TIP;
    const outline = [
        `M ${x + radius} ${y}`,
        `H ${x + width - radius} Q ${x + width} ${y} ${x + width} ${y + radius}`,
        `V ${y + height - radius} Q ${x + width} ${y + height} ${x + width - radius} ${y + height}`,
        `H ${x + width - 45} L ${tip.x} ${tip.y} L ${x + width - 95} ${y + height}`,
        `H ${x + radius} Q ${x} ${y + height} ${x} ${y + height - radius}`,
        `V ${y + radius} Q ${x} ${y} ${x + radius} ${y} Z`,
    ].join(' ');

    return (
        <g
            pointerEvents="none"
            className="motion-safe:animate-bubble-pop"
            style={{ transformBox: 'view-box', transformOrigin: `${tip.x}px ${tip.y}px` }}
        >
            <path
                d={outline}
                filter="url(#hand-drawn)"
                fill="#fbfaf5"
                stroke={INK}
                strokeWidth={4}
                strokeLinejoin="round"
            />
            <text
                className={'select-none'}
                x={x + width / 2}
                y={y + padding + fontSize * 0.8}
                textAnchor="middle"
                fontFamily="'Patrick Hand', sans-serif"
                fontSize={fontSize}
                fill={INK}
            >
                {lines.map((line, index) => (
                    <tspan key={index} x={x + width / 2} dy={index === 0 ? 0 : lineHeight}>
                        {line}
                    </tspan>
                ))}
            </text>
        </g>
    );
}

/** Greedy word wrap; SVG text does not wrap by itself. */
function wrapText(text: string, maxChars: number): string[] {
    const lines: string[] = [];
    for (const word of text.split(/\s+/)) {
        const last = lines.at(-1);
        if (last !== undefined && last.length + 1 + word.length <= maxChars) {
            lines[lines.length - 1] = `${last} ${word}`;
        } else {
            lines.push(word);
        }
    }
    return lines;
}

/** Wooden showcase table with sample products from client projects, bottom-right foreground. */
function ProductTable({ devicesOn, onToggleDevices }: { devicesOn: boolean; onToggleDevices: () => void }) {
    /** Blinking class for lights that are on; respects reduced motion. */
    const blink = devicesOn ? 'motion-safe:animate-pulse' : undefined;
    return (
        <g>
            {/* Table: wooden top and front with a black frame */}
            <path d="M 1200 860 L 1540 860 L 1490 800 L 1240 800 Z" fill="#e0b47a" strokeWidth={6} />
            <rect x={1200} y={860} width={340} height={240} fill="#d9a868" strokeWidth={6} />
            <path d="M 1313 860 L 1313 1100 M 1426 860 L 1426 1100" strokeWidth={5} />
            <Clickable
                label={devicesOn ? 'Sample products (on)' : 'Sample products (off)'}
                pressed={devicesOn}
                zone={{ x: 1240, y: 735, width: 275, height: 115 }}
                onActivate={onToggleDevices}
            >
                {/* Yellow handheld device with black ends */}
                <rect x={1330} y={798} width={56} height={22} rx={3} fill="#f2c230" strokeWidth={3} />
                <path d="M 1330 801 L 1330 818 M 1386 801 L 1386 818" strokeWidth={7} />
                <g stroke="none" fill={devicesOn ? '#4dff7a' : '#3a3a40'} className={blink}>
                    <circle cx={1346} cy={809} r={3} />
                    <circle cx={1358} cy={809} r={3} />
                    <circle cx={1370} cy={809} r={3} />
                </g>
                {/* Black-and-white device on a clear stand */}
                <path
                    d="M 1255 838 L 1320 838 L 1305 806 L 1270 806 Z"
                    fill="#dbeef6"
                    fillOpacity={0.6}
                    strokeWidth={2}
                />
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
                {/* Its screen turns on */}
                <rect
                    x={1264}
                    y={763}
                    width={46}
                    height={32}
                    rx={8}
                    fill={devicesOn ? '#7fe0d4' : '#2f3b45'}
                    stroke="none"
                    transform="rotate(-14 1287 779)"
                    className={blink}
                />
                <rect x={1252} y={752} width={70} height={54} rx={14} fill="none" transform="rotate(-14 1287 779)" />
                {/* Blue device with ears and a round white face */}
                <circle cx={1376} cy={792} r={7} fill="#3fb3c4" strokeWidth={3} />
                <circle cx={1414} cy={792} r={7} fill="#3fb3c4" strokeWidth={3} />
                <ellipse cx={1383} cy={840} rx={9} ry={5} fill="#3fb3c4" strokeWidth={3} />
                <ellipse cx={1407} cy={840} rx={9} ry={5} fill="#3fb3c4" strokeWidth={3} />
                <circle cx={1395} cy={814} r={25} fill="#3fb3c4" strokeWidth={3} />
                <circle
                    cx={1395}
                    cy={818}
                    r={14}
                    fill={devicesOn ? '#fffbe0' : '#eeeeee'}
                    strokeWidth={2}
                    filter={devicesOn ? 'url(#neon-glow)' : undefined}
                    className={blink}
                />
                {/* Pink grinding wheel on a black stand */}
                <rect x={1440} y={838} width={64} height={9} fill={INK} />
                <ellipse cx={1472} cy={804} rx={34} ry={36} fill="#e58fc8" strokeWidth={3} />
                <ellipse cx={1480} cy={804} rx={13} ry={17} fill="#9c4f82" strokeWidth={2} />
                <path
                    d="M 1446 784 Q 1442 804 1446 824 M 1454 776 Q 1449 804 1454 832"
                    stroke="#b9629c"
                    strokeWidth={2}
                />
                <circle
                    cx={1500}
                    cy={843}
                    r={2.5}
                    stroke="none"
                    fill={devicesOn ? '#4dff7a' : '#3a3a40'}
                    className={blink}
                />
            </Clickable>
        </g>
    );
}

/** Handwritten "take a sugus :)" note taped to the desk front below the Sugus box. */
function SugusNote() {
    return (
        <g transform="rotate(-4 618 735)" pointerEvents="none">
            <rect x={570} y={714} width={96} height={42} rx={2} fill="#fffbe6" stroke={INK} strokeWidth={2} />
            {/* Tape */}
            <rect x={604} y={707} width={28} height={12} fill="#f6c431" fillOpacity={0.7} stroke="none" />
            <text
                className={'select-none'}
                x={618}
                y={741}
                textAnchor="middle"
                fontFamily="'Patrick Hand', cursive"
                fontSize={17}
                fill={INK}
            >
                take a sugus :)
            </text>
        </g>
    );
}

/** Small square logo on the dark wall left of the office door. */
function ZelkeaLogo() {
    const x = 1070;
    const y = 395;
    const size = 80;
    return (
        <g>
            <rect x={x} y={y} width={size} height={size} fill="#9461a9" />
            <text
                className={'select-none'}
                x={x + size / 2}
                y={y + 46}
                textAnchor="middle"
                fontFamily="'Trebuchet MS', sans-serif"
                fontSize={22}
                fill="#ffffff"
            >
                zelkea
            </text>
            <text
                className={'select-none'}
                x={x + size / 2}
                y={y + 60}
                textAnchor="middle"
                fontFamily="'Trebuchet MS', sans-serif"
                fontSize={7.8}
                fill="#ffffff"
            >
                Ideas, engineered.
            </text>
        </g>
    );
}
