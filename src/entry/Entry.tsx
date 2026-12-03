/*
 * Entry — drawing plus the room's own interactions: the talking door, the light switch and the
 * WebMCP tools `open_door` and `do_room_cleaning`.
 * Hand-drawn line style, one-point perspective in a 1600×1000 viewBox.
 * Back wall spans x 560–1040, y 220–760. The SVG uses `meet`, so the whole viewBox is always
 * visible; walls, floor and ceiling extend far beyond it to fill any extra screen space.
 */

import { type KeyboardEvent, useEffect, useState } from 'react';

import Hint from '../drawing/Hint';
import { INK, SketchDefs } from '../drawing/sketch';

/** How long a speech bubble stays visible. */
const SPEECH_MS = 4000;

/** How long the door takes to swing open. */
const DOOR_OPEN_MS = 700;

/** Pause after the door has swung open, so its light can fall into the room before the player walks through. */
const ENTER_PAUSE_MS = 600;
/** How long walking through the open door takes: zoom into the doorway while its light fills the screen. */
const ENTER_MS = 1100;
/** Centre of the doorway, where the walk-through zoom heads. */
const DOORWAY_CENTRE = { x: 800, y: 545 };

/** Door panel transform: the hinge is on the right (knob on the left), so opening squeezes the panel to the right. */
const DOOR_PANEL_STYLE = {
    transformBox: 'view-box',
    transformOrigin: '910px 545px',
    transition: `transform ${DOOR_OPEN_MS}ms ease-in-out`,
} as const;

/** Fraction of the doorway left uncovered once the door panel is squeezed to `scaleX(0.22)`. */
const DOORWAY_OPEN_FRACTION = 0.78;

/**
 * Light from the room behind the door grows from the knob side (x 690) in step with the door panel,
 * so it always fills exactly the uncovered part of the doorway.
 */
const DOOR_LIGHT_STYLE = {
    transformBox: 'view-box',
    transformOrigin: '690px 545px',
    transition: `transform ${DOOR_OPEN_MS}ms ease-in-out, opacity ${DOOR_OPEN_MS}ms ease-in-out`,
} as const;

/** How long the cleaning bot takes to drive away from the light switch. */
const BOT_MOVE_MS = 1400;

/** The bot drives forward and to the left across the floor, growing slightly as it nears the viewer. */
const BOT_STYLE = {
    transformBox: 'view-box',
    transformOrigin: '628px 772px',
    transition: `transform ${BOT_MOVE_MS}ms ease-in-out`,
} as const;

/** A line spoken by an object. A new `id` replays the bubble's pop-in, even for the same text. */
type Speech = { id: number; text: string };

/** State updater for a new spoken line; the new id replays the bubble even for the same text. */
function nextSpeech(text: string) {
    return (previous: Speech | undefined): Speech => ({ id: (previous?.id ?? 0) + 1, text });
}

type EntryProps = {
    /** Door code shown as neon on the left wall when the lights are off. */
    neonCode: string;
    /** Called once the player has walked through the door, which starts by itself shortly after it opens. */
    onEnter?: () => void;
};

export default function Entry({ neonCode, onEnter }: EntryProps) {
    /** Lights on: lamp shines, neon code hidden. Lights off: room dark, neon code visible. */
    const [lightsOn, setLightsOn] = useState(true);
    const [doorSpeech, setDoorSpeech] = useState<Speech>();
    const [doorOpen, setDoorOpen] = useState(false);
    const [botMoved, setBotMoved] = useState(false);
    const [entering, setEntering] = useState(false);

    useEffect(() => {
        if (!doorSpeech) {
            return;
        }
        const timeout = setTimeout(() => setDoorSpeech(undefined), SPEECH_MS);
        return () => clearTimeout(timeout);
    }, [doorSpeech]);

    function handleDoorClick() {
        setDoorSpeech(nextSpeech(doorOpen ? 'The door is open.' : "You can't unlock electronic locks."));
    }

    // As soon as the door has opened, the player walks through by themselves: after a short pause the room
    // zooms into the doorway while its light fills the screen (skipped under reduced motion).
    useEffect(() => {
        if (!doorOpen || !onEnter) {
            return;
        }
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => (reducedMotion ? onEnter() : setEntering(true)), DOOR_OPEN_MS + ENTER_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [doorOpen, onEnter]);

    // Hand over to the next room once the walk-through animation has finished
    useEffect(() => {
        if (!entering || !onEnter) {
            return;
        }
        const timer = setTimeout(onEnter, ENTER_MS);
        return () => clearTimeout(timer);
    }, [entering, onEnter]);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }

        /** Tries to open the door with a code. Returns the result text for the agent. */
        async function openDoor(code: string): Promise<string> {
            if (doorOpen) {
                return 'The door is already open.';
            }
            if (code === '') {
                setDoorSpeech(nextSpeech('I need a code.'));
                return 'The door has an electronic lock and needs a numeric code to open. Ask the user for the code.';
            }
            if (code !== neonCode) {
                setDoorSpeech(nextSpeech('Wrong code!'));
                return `The code "${code}" is wrong. The door stays locked.`;
            }
            setDoorSpeech(nextSpeech('Access granted.'));
            setDoorOpen(true);
            await new Promise((resolve) => setTimeout(resolve, DOOR_OPEN_MS));
            return 'The code is correct. The door is now open.';
        }

        // Aborting the signal unregisters the tool: on unmount, and before re-registering with new state.
        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'open_door',
                    description:
                        'Unlocks and opens the electronic door in the room. The door needs a numeric code: ' +
                        'only enter a code the user has told you. Without a code, the door tells you it needs one.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            code: { type: 'string', description: 'The door code given by the user, e.g. "123".' },
                        },
                    },
                    execute: (input) => openDoor(String(input.code ?? '').replace(/\s/g, '')),
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [doorOpen, neonCode]);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }
        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'do_room_cleaning',
                    description:
                        'Starts the cleaning bot standing by the back wall of the room, so it cleans the room.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: async () => {
                        if (botMoved) {
                            return 'The cleaning bot is already cleaning the room.';
                        }
                        setBotMoved(true);
                        await new Promise((resolve) => setTimeout(resolve, BOT_MOVE_MS));
                        return 'The cleaning bot started cleaning and moved away from the back wall.';
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [botMoved]);

    return (
        <>
            <svg
                viewBox="0 0 1600 1000"
                preserveAspectRatio="xMidYMid meet"
                className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
                role="group"
                aria-label={
                    botMoved
                        ? 'A room with a locked door on the back wall, a light switch beside it, a cleaning bot on the floor and a lamp on the left wall.'
                        : 'A room with a locked door on the back wall, a cleaning bot standing beside it and a lamp on the left wall.'
                }
            >
                <SketchDefs />
                <defs>
                    <linearGradient id="lamp-light" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffd84d" stopOpacity={0.55} />
                        <stop offset="1" stopColor="#ffd84d" stopOpacity={0} />
                    </linearGradient>
                    {/* Light falling through the open door: bright at the threshold, fading towards the viewer */}
                    <linearGradient id="door-light" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#fff1b8" stopOpacity={0.85} />
                        <stop offset="1" stopColor="#fff1b8" stopOpacity={0} />
                    </linearGradient>
                </defs>

                {/* Everything zooms into the doorway when the player walks through the open door */}
                <g
                    style={{
                        transformBox: 'view-box',
                        transformOrigin: `${DOORWAY_CENTRE.x}px ${DOORWAY_CENTRE.y}px`,
                        transition: `transform ${ENTER_MS}ms ease-in`,
                        transform: entering ? 'scale(6)' : 'none',
                    }}
                >
                    {/* Colour washes under the ink lines */}
                    <g filter="url(#wash)" opacity={0.9}>
                        <polygon
                            points="-3000,-4000 4600,-4000 4600,-1792 1040,220 560,220 -3000,-1792"
                            fill="#f3e7cf"
                        />
                        <polygon points="-3000,-1792 560,220 560,760 -1943,3000 -3000,3000" fill="#b9d6e3" />
                        <polygon points="4600,-1792 1040,220 1040,760 3543,3000 4600,3000" fill="#a6c8da" />
                        <polygon points="560,220 1040,220 1040,760 560,760" fill="#d6e8ef" />
                        <polygon points="-1943,3000 3543,3000 1040,760 560,760" fill="#d8b28a" />
                        {/* Dark doorway behind the door panel, visible once the door swings open */}
                        <polygon points="690,760 690,330 910,330 910,760" fill="#2b2b3a" />
                        <polygon
                            points="690,760 690,330 910,330 910,760"
                            fill="#c4553b"
                            style={{ ...DOOR_PANEL_STYLE, transform: doorOpen ? 'scaleX(0.22)' : 'none' }}
                        />
                        {lightsOn && <polygon points="222,336 290,322 470,820 60,860" fill="url(#lamp-light)" />}
                    </g>

                    <g
                        filter="url(#hand-drawn)"
                        fill="none"
                        stroke={INK}
                        strokeWidth={4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        {/* Room edges */}
                        <path d="M -3000 -1792 L 560 220 L 560 760 L -1943 3000" />
                        <path d="M 4600 -1792 L 1040 220 L 1040 760 L 3543 3000" />
                        <path d="M 560 220 L 1040 220" />
                        <path d="M 560 760 L 1040 760" />

                        <Door open={doorOpen} onClick={handleDoorClick} />
                        <LightSwitch on={lightsOn} reachable={botMoved} onToggle={() => setLightsOn((on) => !on)} />
                        <WallLamp on={lightsOn} />
                        {/* Drawn after the switch so it hides it until it drives away */}
                        <CleaningBot moved={botMoved} />
                    </g>
                    <ZuehlkeLogo />

                    <rect
                        x={-3000}
                        y={-4000}
                        width={7600}
                        height={7000}
                        fill="#0b1030"
                        opacity={lightsOn ? 0 : 0.85}
                        pointerEvents="none"
                    />
                    {/* Above the dark overlay: light from the room behind the door stays bright when the lights are off */}
                    <DoorLight open={doorOpen} />
                    <BotEyesGlow moved={botMoved} visible={!lightsOn} />
                    <NeonCode code={neonCode} visible={!lightsOn} />
                    {/* Live region: screen readers announce what the door says */}
                    <g aria-live="polite">
                        {doorSpeech && <SpeechBubble key={doorSpeech.id} text={doorSpeech.text} />}
                    </g>
                </g>
                {/* The light behind the door fills the screen as the player steps through */}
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
            <Hint>You are a burglar breaking into Zühlke.</Hint>
        </>
    );
}

/** Right wall edges: from the back wall's corners (1040, 220) and (1040, 760) towards the viewer. */
const WALL_TOP_SLOPE = (-1792 - 220) / (4600 - 1040);
const WALL_BOTTOM_SLOPE = (3000 - 760) / (3543 - 1040);
/** Where the right wall's edges meet: the vanishing point of its horizontal lines. */
const WALL_VANISHING_X = 1040 + (760 - 220) / (WALL_TOP_SLOPE - WALL_BOTTOM_SLOPE);
/** Screen distance from the vanishing point per pixel of wall height (constant in one-point perspective). */
const WALL_SPREAD = (1040 - WALL_VANISHING_X) / 540;
/** Camera distance to the back wall in wall heights: sets how strongly depth is foreshortened. */
const CAMERA_DISTANCE = 2.5;

/** Logo on the right wall: its front edge's screen x, its size and its top edge in wall heights. */
const WALL_LOGO = { frontX: 1520, size: 0.32, top: 0.75 };

/**
 * Screen point for a point on the logo, in logo units: x 0–100 from its back edge to its front
 * edge, y 0–100 from top to bottom. Depth is converted with real perspective, so equal steps
 * along the wall get wider towards the viewer.
 */
function wallLogoPoint(logoX: number, logoY: number) {
    const focal = CAMERA_DISTANCE * 540;
    const frontDepth = (WALL_SPREAD * focal) / (WALL_LOGO.frontX - WALL_VANISHING_X);
    const depth = frontDepth + WALL_LOGO.size * (1 - logoX / 100);
    const x = WALL_VANISHING_X + (WALL_SPREAD * focal) / depth;
    const wallHeight = (x - WALL_VANISHING_X) / WALL_SPREAD;
    const wallBottom = 760 + WALL_BOTTOM_SLOPE * (x - 1040);
    const height = WALL_LOGO.top - (logoY / 100) * WALL_LOGO.size;
    return { x, y: wallBottom - height * wallHeight };
}

/** SVG matrix that draws logo units around (logoX, logoY) onto the wall: the local slice of the perspective. */
function wallLogoMatrix(logoX: number, logoY: number) {
    const origin = wallLogoPoint(logoX, logoY);
    const right = wallLogoPoint(logoX + 1, logoY);
    const down = wallLogoPoint(logoX, logoY + 1);
    return `matrix(${right.x - origin.x} ${right.y - origin.y} ${down.x - origin.x} ${down.y - origin.y} ${origin.x} ${origin.y})`;
}

/** Approximate glyph widths (in em) of the logo font, to place each letter on its own. */
const GLYPH_WIDTHS: Record<string, number> = {
    z: 0.48,
    ü: 0.56,
    h: 0.56,
    l: 0.29,
    k: 0.52,
    e: 0.55,
    m: 0.83,
    p: 0.56,
    o: 0.55,
    w: 0.76,
    r: 0.41,
    i: 0.29,
    n: 0.56,
    g: 0.5,
    d: 0.56,
    s: 0.43,
    a: 0.53,
    ' ': 0.3,
};

/** One line of logo text, centred on logo x 50; every letter gets its own perspective matrix. */
function WallLogoText({ text, baseline, fontSize }: { text: string; baseline: number; fontSize: number }) {
    const widths = [...text].map((char) => (GLYPH_WIDTHS[char] ?? 0.55) * fontSize);
    const total = widths.reduce((sum, width) => sum + width, 0);
    let x = 50 - total / 2;
    return [...text].map((char, i) => {
        const centre = x + widths[i] / 2;
        x += widths[i];
        return (
            <text
                className={'select-none'}
                key={i}
                transform={wallLogoMatrix(centre, baseline)}
                fontSize={fontSize}
                textAnchor="middle"
            >
                {char}
            </text>
        );
    });
}

/** Zühlke logo on the right wall, like the reception's: a purple square in the wall's perspective. */
function ZuehlkeLogo() {
    const corners = [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
    ].map(([x, y]) => wallLogoPoint(x, y));
    return (
        <g aria-label="Zühlke logo" role="img">
            <polygon points={corners.map(({ x, y }) => `${x},${y}`).join(' ')} fill="#9461a9" />
            <g fontFamily="'Trebuchet MS', sans-serif" fill="#ffffff">
                <WallLogoText text="zühlke" baseline={57.5} fontSize={27.5} />
                <WallLogoText text="empowering ideas" baseline={75} fontSize={10.6} />
            </g>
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

function Door({ open, onClick }: { open: boolean; onClick: () => void }) {
    const handleKeyDown = activateOnEnterOrSpace(onClick);

    return (
        <g
            role="button"
            tabIndex={0}
            aria-label={open ? 'Door (open)' : 'Door (locked)'}
            onClick={onClick}
            onKeyDown={handleKeyDown}
            className="group cursor-pointer outline-none"
        >
            {/* Focus highlight: a marker-style glow around the frame, shown only for keyboard focus */}
            <path
                d="M 676 762 L 676 316 L 924 316 L 924 762"
                stroke="#ffb627"
                strokeWidth={12}
                opacity={0}
                className="transition-opacity duration-150 group-focus-visible:opacity-90"
            />
            {/* Invisible hit area: the door outline itself has no fill to click on */}
            <rect x={690} y={330} width={220} height={430} fill="none" stroke="none" pointerEvents="all" />
            {/* Door frame */}
            <path d="M 690 760 L 690 330 L 910 330 L 910 760" />
            {/* Door panel: its free edge and knob swing towards the hinge when the door opens */}
            <g style={{ ...DOOR_PANEL_STYLE, transform: open ? 'scaleX(0.22)' : 'none' }}>
                <path d="M 690 330 L 690 760" />
                <circle cx={712} cy={556} r={8} fill="#f2c14e" />
            </g>
        </g>
    );
}

/** Upright cleaning robot with a mop, standing on the floor in front of the light switch. */
/** Where the cleaning bot ends up after `do_room_cleaning`. */
function botTransform(moved: boolean) {
    return moved ? 'translate(-148px, 128px) scale(1.2)' : 'none';
}

/** The bot's eye positions, shared by the drawing and the glow above the dark overlay. */
const BOT_EYES = [
    { cx: 615, cy: 532 },
    { cx: 641, cy: 532 },
];

function CleaningBot({ moved }: { moved: boolean }) {
    return (
        <g style={{ ...BOT_STYLE, transform: botTransform(moved) }}>
            {/* Wheels */}
            <circle cx={596} cy={756} r={16} fill="#5a5a5a" />
            <circle cx={660} cy={756} r={16} fill="#5a5a5a" />
            {/* Body */}
            <rect x={578} y={560} width={100} height={182} rx={18} fill="#eef0f2" />
            <path d="M 578 650 L 678 650" />
            <circle cx={628} cy={696} r={9} fill="#5fb3a8" />
            {/* Head with visor and eyes */}
            <path d="M 586 560 Q 586 496 628 496 Q 670 496 670 560 Z" fill="#eef0f2" />
            <rect x={598} y={520} width={60} height={24} rx={10} fill="#2f3b45" />
            {BOT_EYES.map((eye) => (
                <circle key={eye.cx} {...eye} r={5} fill="#7fe0d4" stroke="none" />
            ))}
            {/* Antenna */}
            <path d="M 628 496 L 628 474" />
            <circle cx={628} cy={470} r={6} fill="#f2c14e" />
            {/* Arm holding a mop */}
            <path d="M 578 610 Q 554 626 554 660" />
            <path d="M 554 600 L 554 772" strokeWidth={5} />
            <path d="M 534 772 Q 554 754 574 772 Z" fill="#5fb3a8" />
        </g>
    );
}

/**
 * Clickable light switch. While the cleaning bot stands in front of it (`reachable` false), the bot
 * blocks pointer clicks and the switch is left out of the tab order.
 */
function LightSwitch({ on, reachable, onToggle }: { on: boolean; reachable: boolean; onToggle: () => void }) {
    return (
        <g
            role="button"
            tabIndex={reachable ? 0 : -1}
            aria-hidden={!reachable}
            aria-label={on ? 'Light switch (lights on)' : 'Light switch (lights off)'}
            aria-pressed={on}
            onClick={onToggle}
            onKeyDown={activateOnEnterOrSpace(onToggle)}
            className="group cursor-pointer outline-none"
        >
            {/* Focus highlight, shown only for keyboard focus */}
            <rect
                x={604}
                y={518}
                width={48}
                height={60}
                rx={8}
                stroke="#ffb627"
                strokeWidth={10}
                opacity={0}
                className="transition-opacity duration-150 group-focus-visible:opacity-90"
            />
            {/* Invisible hit area, a little larger than the small switch plate */}
            <rect x={604} y={518} width={48} height={60} fill="none" stroke="none" pointerEvents="all" />
            <rect x={614} y={528} width={28} height={40} rx={3} fill="#fbfaf5" />
            <path d={on ? 'M 628 538 L 628 548' : 'M 628 548 L 628 558'} strokeWidth={5} />
        </g>
    );
}

/**
 * Glowing copy of the bot's eyes, drawn above the dark overlay so they shine when the lights are
 * off. Moves with the bot by sharing its transform and transition.
 */
function BotEyesGlow({ moved, visible }: { moved: boolean; visible: boolean }) {
    return (
        <g pointerEvents="none" style={{ ...BOT_STYLE, transform: botTransform(moved) }}>
            <g filter="url(#neon-glow)" opacity={visible ? 1 : 0} className="transition-opacity duration-500">
                {BOT_EYES.map((eye) => (
                    <circle key={eye.cx} {...eye} r={6} fill="#a8fff4" />
                ))}
            </g>
        </g>
    );
}

/** Lit room behind the door: a glowing doorway and a beam spreading across the floor towards the viewer. */
function DoorLight({ open }: { open: boolean }) {
    return (
        <g
            pointerEvents="none"
            style={{
                ...DOOR_LIGHT_STYLE,
                transform: open ? `scaleX(${DOORWAY_OPEN_FRACTION})` : 'scaleX(0)',
                opacity: open ? 1 : 0,
            }}
        >
            {/* Doorway: the full opening, scaled down to the uncovered part */}
            <rect x={690} y={330} width={220} height={430} fill="#fff6d6" />
            {/* Beam on the floor; its edges point back to the light source behind the door */}
            <polygon points="690,760 910,760 1120,1100 420,1100" fill="url(#door-light)" filter="url(#soft-light)" />
        </g>
    );
}

function WallLamp({ on }: { on: boolean }) {
    return (
        <g>
            {/* Arm from the left wall and bell shade */}
            <path d="M 190 300 Q 210 270 238 282" />
            <path d="M 236 276 L 262 270 L 290 322 L 222 336 Z" fill="#f5c84c" />
            <circle cx={258} cy={334} r={8} fill={on ? '#fff6c2' : '#8a8a8a'} />
            {/* Light rays */}
            {on && (
                <g strokeWidth={3}>
                    <path d="M 236 350 L 214 450" />
                    <path d="M 258 352 L 262 470" />
                    <path d="M 280 346 L 320 440" />
                </g>
            )}
        </g>
    );
}

/** Where the bubble's tail points: just right of the door's top-right corner. */
const BUBBLE_TAIL_TIP = { x: 918, y: 382 };

function SpeechBubble({ text }: { text: string }) {
    const lines = wrapText(text, 18);
    const fontSize = 40;
    const lineHeight = 46;
    const padding = 34;
    const radius = 28;
    const x = 945;
    const width = 400;
    const height = 2 * padding + lines.length * lineHeight - (lineHeight - fontSize);
    const y = BUBBLE_TAIL_TIP.y - 70 - height;
    const tip = BUBBLE_TAIL_TIP;
    const outline = [
        `M ${x + radius} ${y}`,
        `H ${x + width - radius} Q ${x + width} ${y} ${x + width} ${y + radius}`,
        `V ${y + height - radius} Q ${x + width} ${y + height} ${x + width - radius} ${y + height}`,
        `H ${x + 95} L ${tip.x} ${tip.y} L ${x + 45} ${y + height}`,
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

function NeonCode({ code, visible }: { code: string; visible: boolean }) {
    if (!visible) {
        return <></>;
    }

    return (
        <text
            x={140}
            y={520}
            opacity={visible ? 1 : 0}
            filter="url(#neon-glow)"
            fontFamily="'Patrick Hand', sans-serif"
            fontSize={120}
            letterSpacing={12}
            fill="none"
            stroke="#ff4fd8"
            strokeWidth={4}
            className={'select-none'}
        >
            {code}
        </text>
    );
}
