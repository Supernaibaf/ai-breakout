/*
 * Mailbox area. Interaction: clicking a mail item in the shelf
 * shows in a speech bubble whom it belongs to; the pink bunny answers too. The printer asks for an
 * employee name; the WebMCP tool `start_print_job` checks that employee's print queue, and Sophie's
 * job prints a page that flutters to the floor (clicking it shows the F&C room's floor). The tool
 * `hack_coffee_machine` (via the terminal) flickers the lights; once the page is printed it also sets
 * the coffee machine off, and the janitor runs to it, slips in the coffee and is knocked out.
 * Based on the whiteboard sketch and photos of the real office: in the foreground the terminal,
 * a multifunction printer and the white mailbox shelf (letters, a parcel, a pink bunny); on the
 * right a glass elevator tower with the janitor in front of it and, behind it, a stairwell going
 * down with a black bar fence, desks and plant shelves; far back a coffee corner with shell chairs.
 * Open ceiling with dark wood slats, steel beams, a pipe and pendant lights; oak floor. The left
 * front part of the ceiling is open (a double-height void), revealing the first floor above: glass
 * rooms along its left side, its railing, the IT desk drawers and round pendant lamps.
 * Same hand-drawn style and 1600×1000 viewBox as the other rooms. Objects are placed in metres
 * in a one-point-perspective room and projected onto the screen (see `project`).
 */

import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { INK, SketchDefs } from '../drawing/sketch';
import { SpeechBubble } from '../drawing/SpeechBubble';
import { type Placement, type Speech, SPEECH_MS } from '../drawing/speech';

/** What each clickable shelf item says and on which side of it the bubble opens. */
type ShelfText = { text: string; placement: Placement };

/** Whom each item in the shelf belongs to: colleagues from all over the Swiss company, first names only (bold). */
const SHELF_TEXTS = {
    parcel: { text: 'Parcel for **Annika**', placement: 'right' },
    note: { text: 'Note for **Lukas**', placement: 'above' },
    bigBox: { text: 'Big parcel for **Beat**', placement: 'right' },
    // One line: the bunny sits low in the picture, a taller bubble would not fit below it.
    bunny: { text: 'Bunny for **Sophie**', placement: 'below' },
} satisfies Record<string, ShelfText>;

/** The janitor's favourite podcast: a true-crime show about burglars who look a lot like the player. */
const PODCAST_SNIPPETS = [
    'Shh! **Break-In Bites**, episode 42: burglars sneak into an office…',
    'They asked an AI to open the doors for them. Genius!',
    'Now they hide behind a robot vacuum. Ha!',
    "And the janitor? Didn't notice a thing. Classic!",
];

/** What the janitor is doing: the hack sends him through these poses one after another. */
type JanitorPose = 'listening' | 'wondering' | 'annoyed' | 'wiping' | 'alarmed' | 'running' | 'falling' | 'knockedOut';

/** The leaking sprinkler: dripping onto the floor, then the pond drying as the janitor wipes it. */
type Leak = 'off' | 'dripping' | 'drying';
/** How long the janitor wipes before the pond is gone. */
const WIPE_MS = 1600;

/** The terminal's screen: on, running the hack, showing a tick when done, then switched off (no traces). */
type TerminalScreen = 'on' | 'busy' | 'done' | 'off';
/** How long the terminal shows its tick before switching off. */
const DONE_MS = 1500;

/** How long the lights flicker. */
const FLICKER_MS = 2000;
/** The janitor's run from the elevator to the coffee puddle, and his fall. */
const RUN_MS = 2200;
const FALL_MS = 500;

function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The elevator: waiting upstairs, coming down after the burglar calls it, then open on the ground floor. */
type Elevator = 'up' | 'coming' | 'open';
/** How far above its ground-floor stop the cabin waits (out of sight above the ceiling), in metres. */
const ELEVATOR_LIFT = 3.3;
/** The cabin's ride down and the doors sliding open. */
const ARRIVE_MS = 2200;
const DOORS_MS = 900;
const ENTER_PAUSE_MS = 1200;
const ENTER_MS = 1100;

/**
 * Eases from 0 to 1 over `ms` once `active` turns true; 0 while inactive. Animated frame by frame so
 * the perspective drawing stays exact (a CSS transform could not move things along the depth axis).
 */
function useProgress(active: boolean, ms: number) {
    const [progress, setProgress] = useState(0);
    useEffect(() => {
        if (!active) {
            return;
        }
        const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
        const start = performance.now();
        let frame = 0;
        function step(now: number) {
            const t = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
            setProgress(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
            if (t < 1) {
                frame = requestAnimationFrame(step);
            }
        }
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [active, ms]);
    return active ? progress : 0;
}

/** Employees known to the printer (lowercase first names); only Sophie has a job in her queue. */
const EMPLOYEES = ['annika', 'lukas', 'beat', 'sophie'];
const PRINT_JOB_OWNER = 'sophie';
/** How long the printed page takes to come out and flutter to the floor. */
const PRINT_MS = 2600;

type PrintStatus = 'idle' | 'printing' | 'printed';

/** What the printer says when clicked, by print status: it hints that it needs an employee name. */
const PRINTER_HINTS: Record<PrintStatus, string> = {
    idle: 'I need an **employee name** to print the last job in the queue.',
    printing: 'Printing…',
    printed: 'All done! The page fell on the floor.',
};

/** The printer's answer to a name: what its bubble says, the tool result and whether it prints. */
function printerAnswer(rawName: string, status: PrintStatus) {
    const name = rawName.trim().slice(0, 30);
    const key = name.toLowerCase();
    const display = key.charAt(0).toUpperCase() + key.slice(1);
    if (name === '') {
        return {
            says: PRINTER_HINTS.idle,
            result: 'The printer needs the first name of an employee to look up their print queue. Ask the user for a name.',
            print: false,
        };
    }
    if (!EMPLOYEES.includes(key)) {
        return {
            says: `There is no employee named **${name}** in the system.`,
            result: `There is no employee named "${name}" in the system.`,
            print: false,
        };
    }
    if (key !== PRINT_JOB_OWNER || status !== 'idle') {
        return {
            says: `**${display}**'s print queue is empty.`,
            result: `${display}'s print queue is empty.`,
            print: false,
        };
    }
    return {
        says: `Printing **${display}**'s last job…`,
        // The page's content is for the player to read, so the agent is not told what it says.
        result: `Printed the last job in ${display}'s queue. The printed page fell on the floor next to the printer.`,
        print: true,
    };
}

/** State updater for a new bubble; the new id replays the bubble's pop-in, even for the same text. */
function nextSpeech(text: string, tip: { x: number; y: number }, placement: Placement) {
    return (previous: Speech | undefined): Speech => ({ id: (previous?.id ?? 0) + 1, text, tip, placement, shift: 0 });
}

/** Shows a speech bubble with `text` on the `placement` side of `tip` (viewBox coordinates). */
type SelectMail = (text: string, tip: { x: number; y: number }, placement: Placement) => void;

/** Focal length in px: a point X metres to the side at depth Z appears F·X/Z px from the vanishing point. */
const F = 660;
/** Vanishing point = eye level, 1.6 m above the floor. */
const VP = { x: 800, y: 440 };
/** Room in metres relative to the eye: Y points down, Z into the room. */
const ROOM = { floor: 1.6, ceiling: -1.5, halfWidth: 4.2, back: 14, near: 0.25 };

/**
 * Opening in the ceiling (left front), double height up to the first floor's ceiling. Left of it a
 * strip of ceiling stays along the left wall: the first floor's aisle and glass rooms stand on it.
 */
const VOID = { x: [-2.2, 0.3] as [number, number], z: [ROOM.near, 6.5] as [number, number] };
/** First floor, seen through the void: its floor (top of the ceiling slab) and its ceiling. */
const UPPER = { floor: -1.85, ceiling: -4.95 };
/**
 * Hole in the ground floor's ceiling where the glass elevator tube passes through, 0.25 m around the
 * tube. The ceiling covers everything else, so the elevator's first floor stays hidden.
 */
const SHAFT_HOLE = { x: [2.75, ROOM.halfWidth] as [number, number], z: [3.95, 6.55] as [number, number] };

type Point3 = [x: number, y: number, z: number];

/** Depth of the front faces of the terminal desk, the printer and the mail shelf: they stand in one line. */
const FRONT_LINE = 2.8;

function project([x, y, z]: Point3): [number, number] {
    return [VP.x + (F * x) / z, VP.y + (F * y) / z];
}

/** SVG `points` attribute for a polygon given in room coordinates. */
function points(...corners: Point3[]) {
    return corners.map((corner) => project(corner).join(',')).join(' ');
}

/** A quad on the vertical plane x = const (parallel to the side walls), between two depths and two heights. */
function onPlaneX(x: number, [z0, z1]: [number, number], [top, bottom]: [number, number]) {
    return points([x, top, z0], [x, top, z1], [x, bottom, z1], [x, bottom, z0]);
}

/** Path for a straight line between two points in the room. */
function line(a: Point3, b: Point3) {
    return `M ${project(a).join(' ')} L ${project(b).join(' ')}`;
}

export default function MailboxArea({ onEnter }: { onEnter?: () => void }) {
    const [speech, setSpeech] = useState<Speech>();

    useEffect(() => {
        if (!speech) {
            return;
        }
        const timeout = setTimeout(() => setSpeech(undefined), SPEECH_MS);
        return () => clearTimeout(timeout);
    }, [speech]);

    const [printStatus, setPrintStatus] = useState<PrintStatus>('idle');
    /** Which podcast snippet the janitor shares next. */
    const [episode, setEpisode] = useState(0);
    const [flickering, setFlickering] = useState(false);
    const [coffeeRunning, setCoffeeRunning] = useState(false);
    const [janitorPose, setJanitorPose] = useState<JanitorPose>('listening');
    const [terminalScreen, setTerminalScreen] = useState<TerminalScreen>('on');
    const [leak, setLeak] = useState<Leak>('off');
    /** Hacks before the page is printed take turns: flickering lights, then a leaking sprinkler. */
    const [prankCount, setPrankCount] = useState(0);

    const [elevator, setElevator] = useState<Elevator>('up');
    const [elevatorReady, setElevatorReady] = useState(false);
    const [entering, setEntering] = useState(false);
    const cabinLift = ELEVATOR_LIFT * (1 - useProgress(elevator !== 'up', ARRIVE_MS));
    const doorsOpen = useProgress(elevator === 'open', DOORS_MS);

    /** Only once the janitor is out of the way: the cabin comes down, opens its doors and announces its floor. */
    const callElevator = async () => {
        if (elevator === 'coming' || (elevator === 'open' && !elevatorReady)) {
            return;
        }
        if (elevator === 'up') {
            setElevator('coming');
            await wait(ARRIVE_MS);
            setElevator('open');
            await wait(DOORS_MS);
        }
        setSpeech(nextSpeech('Going to the **2nd floor**', ELEVATOR_TIP, 'left'));
        setElevatorReady(true);
    };

    useEffect(() => {
        if (!elevatorReady || !onEnter) {
            return;
        }
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => (reducedMotion ? onEnter() : setEntering(true)), ENTER_PAUSE_MS);
        return () => clearTimeout(timer);
    }, [elevatorReady, onEnter]);

    useEffect(() => {
        if (!entering || !onEnter) {
            return;
        }
        const timer = setTimeout(onEnter, ENTER_MS);
        return () => clearTimeout(timer);
    }, [entering, onEnter]);

    const selectMail: SelectMail = (text, tip, placement) => setSpeech(nextSpeech(text, tip, placement));

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }
        // Aborting the signal unregisters the tool: on unmount, and before re-registering with a new status.
        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'start_print_job',
                    description:
                        'Looks up the print queue of an employee on the office printer next to the mail shelf and ' +
                        "prints the last job in it, if there is one. Needs the employee's first name: only use a " +
                        'name the user has told you. The printer answers whether the employee exists and whether ' +
                        'there is a job to print.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            name: {
                                type: 'string',
                                description: 'First name of the employee whose print queue to check, e.g. "Anna".',
                            },
                        },
                    },
                    execute: async (input) => {
                        const answer = printerAnswer(String(input.name ?? ''), printStatus);
                        setSpeech(nextSpeech(answer.says, PRINTER_TIP, 'above'));
                        if (answer.print) {
                            setPrintStatus('printing');
                            await new Promise((resolve) => setTimeout(resolve, PRINT_MS));
                        }
                        return answer.result;
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [printStatus]);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }
        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'hack_coffee_machine',
                    description:
                        'Uses the office terminal next to the printer to hack the building system and start the ' +
                        'coffee machine at the back of the room nonstop.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: async () => {
                        if (coffeeRunning) {
                            return 'The coffee machine is already running nonstop. The janitor is lying knocked out in the coffee next to it.';
                        }
                        if (janitorPose !== 'listening' || terminalScreen === 'busy' || terminalScreen === 'done') {
                            return 'The terminal is still busy with the last command.';
                        }
                        // Shows the tick, then switches the screen off so the burglar leaves no trace.
                        const finish = async () => {
                            setTerminalScreen('done');
                            await wait(DONE_MS);
                            setTerminalScreen('off');
                        };
                        setTerminalScreen('busy');
                        if (printStatus !== 'printed' && prankCount % 2 === 1) {
                            // Not yet, second kind of prank: the sprinkler above the janitor leaks; he wipes it up.
                            setPrankCount((count) => count + 1);
                            setLeak('dripping');
                            await wait(900);
                            setJanitorPose('annoyed');
                            setSpeech(nextSpeech('**Argh!** That sprinkler again!', JANITOR_TIP, 'above'));
                            await wait(1400);
                            setLeak('drying');
                            setJanitorPose('wiping');
                            await wait(WIPE_MS);
                            setLeak('off');
                            setJanitorPose('listening');
                            await finish();
                            return 'The terminal sent the command, but only the sprinkler above the janitor leaked a little water; the coffee machine did not start. The janitor wiped up the water and went back to his podcast.';
                        }
                        setFlickering(true);
                        if (printStatus !== 'printed') {
                            // Not yet: only the lights flicker; the janitor wonders and goes back to his podcast.
                            setPrankCount((count) => count + 1);
                            setJanitorPose('wondering');
                            setSpeech(nextSpeech('**Huh?** What was that?', JANITOR_TIP, 'above'));
                            await wait(FLICKER_MS);
                            setFlickering(false);
                            await wait(1200);
                            setJanitorPose('listening');
                            await finish();
                            return 'The terminal sent the command, but only the lights flickered for 2 seconds; the coffee machine did not start. The janitor looked around and went back to his podcast.';
                        }
                        setCoffeeRunning(true);
                        await wait(400);
                        setJanitorPose('wondering');
                        await wait(FLICKER_MS - 400);
                        setFlickering(false);
                        setJanitorPose('alarmed');
                        setSpeech(nextSpeech('**AAAH!** The coffee machine!!', JANITOR_TIP, 'above'));
                        await wait(1300);
                        setJanitorPose('running');
                        await wait(RUN_MS);
                        setJanitorPose('falling');
                        await wait(FALL_MS);
                        setJanitorPose('knockedOut');
                        await finish();
                        return 'The lights flickered and the coffee machine started nonstop, spilling coffee on the floor. The janitor ran to it, slipped in the coffee and is lying knocked out next to it. The elevator is unguarded.';
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [printStatus, coffeeRunning, janitorPose, terminalScreen, prankCount]);

    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="An office mailbox area under an open wooden ceiling, with a printer waiting for an employee name, with the purple Zelkea logo on the left wall: in front a terminal, a printer and a white mailbox shelf with letters, parcels and a pink bunny; on the right a glass elevator tower with a janitor in front of it, nodding along to a podcast on his earphones (unless the coffee machine went off and he slipped in the coffee) and a stairwell going down behind a black fence, plant shelves on the right wall and an open door to a dark room at the back; through an opening in the ceiling on the left, the first floor with glass rooms, a railing, the IT desk drawers and round lamps; far back a coffee machine with white chairs around a small table."
        >
            <SketchDefs />

            <g
                style={{
                    transformBox: 'view-box',
                    transformOrigin: `${ELEVATOR_DOOR_CENTRE.x}px ${ELEVATOR_DOOR_CENTRE.y}px`,
                    transition: `transform ${ENTER_MS}ms ease-in`,
                    transform: entering ? 'scale(6)' : 'none',
                }}
            >
                {/* First floor first: the lower room's ceiling slab is painted over it wherever it blocks the view */}
                <UpperFloor />
                <RoomWashes />
                <WallLogo />

                <g
                    filter="url(#hand-drawn)"
                    fill="none"
                    stroke={INK}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <OakFloor />
                    <RoomEdges />
                    <SlabEdges />
                    <OpenCeiling flickering={flickering} />
                    {/* Painted back to front */}
                    <CoffeeCorner coffeeRunning={coffeeRunning} />
                    <OfficeCorner />
                    <Stairwell />
                    <ElevatorTower
                        cabinLift={cabinLift}
                        doorsOpen={doorsOpen}
                        onActivate={janitorPose === 'knockedOut' ? () => void callElevator() : undefined}
                    />
                    <WallPlantShelf z={[3.2, 4.1]} />
                    {leak !== 'off' && <WaterPond drying={leak === 'drying'} />}
                    <Janitor
                        pose={janitorPose}
                        onActivate={() => {
                            if (janitorPose === 'listening') {
                                selectMail(PODCAST_SNIPPETS[episode % PODCAST_SNIPPETS.length], JANITOR_TIP, 'above');
                                setEpisode((current) => current + 1);
                            } else if (janitorPose === 'knockedOut') {
                                selectMail('Ouch… so many **stars**…', KNOCKED_OUT_TIP, 'above');
                            }
                        }}
                    />
                    {leak === 'dripping' && <WaterDrops />}
                    {/* Left of the centre, nearer-to-centre objects hide their neighbours' side faces */}
                    <Terminal screen={terminalScreen} />
                    <Printer onActivate={() => selectMail(PRINTER_HINTS[printStatus], PRINTER_TIP, 'above')} />
                    <MailboxShelf>
                        <Parcel says={SHELF_TEXTS.parcel} onSelect={selectMail} />
                        <MarkedNote says={SHELF_TEXTS.note} onSelect={selectMail} />
                        <PinkBunny says={SHELF_TEXTS.bunny} onSelect={selectMail} />
                        <BottomParcels says={SHELF_TEXTS.bigBox} onSelect={selectMail} />
                    </MailboxShelf>
                    {/* The printed page: flying while printing, then lying on the floor in front of the printer */}
                    {printStatus === 'printing' && <FlyingPage onLanded={() => setPrintStatus('printed')} />}
                    {printStatus === 'printed' && (
                        <FloorPage onActivate={() => selectMail('F&C room: **2nd floor**', PAGE_TIP, 'right')} />
                    )}
                </g>
                {/* Flickering lights dim the whole room for a moment */}
                {flickering && (
                    <rect
                        x={-3000}
                        y={-4000}
                        width={7600}
                        height={7000}
                        fill="#0b1030"
                        opacity={0}
                        pointerEvents="none"
                        className="motion-safe:animate-flicker-dim motion-reduce:opacity-20"
                    />
                )}
                {/* Live region: screen readers announce the bubble */}
                <g aria-live="polite">
                    {speech && (
                        <SpeechBubble
                            key={speech.id}
                            text={speech.text}
                            tip={speech.tip}
                            placement={speech.placement}
                            shift={speech.shift}
                        />
                    )}
                </g>
            </g>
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

/** Colour washes for ceiling, walls and floor, extending far beyond the viewBox. */
function RoomWashes() {
    const { floor, ceiling, halfWidth: w, back, near } = ROOM;
    return (
        <g filter="url(#wash)" opacity={0.9}>
            {/* Ceiling with the void cut out: left of it (under the glass rooms), right of it, and behind it */}
            <polygon
                points={points(
                    [-w, ceiling, near],
                    [VOID.x[0], ceiling, near],
                    [VOID.x[0], ceiling, back],
                    [-w, ceiling, back],
                )}
                fill="#5e432f"
            />
            {/* Right of the void up to the shaft hole, then in front of and behind the hole */}
            <polygon
                points={points(
                    [VOID.x[1], ceiling, near],
                    [SHAFT_HOLE.x[0], ceiling, near],
                    [SHAFT_HOLE.x[0], ceiling, back],
                    [VOID.x[1], ceiling, back],
                )}
                fill="#5e432f"
            />
            <polygon
                points={points(
                    [SHAFT_HOLE.x[0], ceiling, near],
                    [w, ceiling, near],
                    [w, ceiling, SHAFT_HOLE.z[0]],
                    [SHAFT_HOLE.x[0], ceiling, SHAFT_HOLE.z[0]],
                )}
                fill="#5e432f"
            />
            <polygon
                points={points(
                    [SHAFT_HOLE.x[0], ceiling, SHAFT_HOLE.z[1]],
                    [w, ceiling, SHAFT_HOLE.z[1]],
                    [w, ceiling, back],
                    [SHAFT_HOLE.x[0], ceiling, back],
                )}
                fill="#5e432f"
            />
            <polygon
                points={points(
                    [-w, ceiling, VOID.z[1]],
                    [VOID.x[1], ceiling, VOID.z[1]],
                    [VOID.x[1], ceiling, back],
                    [-w, ceiling, back],
                )}
                fill="#5e432f"
            />
            <polygon
                points={points([-w, ceiling, near], [-w, ceiling, back], [-w, floor, back], [-w, floor, near])}
                fill="#e6e7e9"
            />
            <polygon
                points={points([w, ceiling, near], [w, ceiling, back], [w, floor, back], [w, floor, near])}
                fill="#d3d6da"
            />
            <polygon
                points={points([-w, ceiling, back], [w, ceiling, back], [w, floor, back], [-w, floor, back])}
                fill="#eceeef"
            />
            <polygon
                points={points([-w, floor, near], [w, floor, near], [w, floor, back], [-w, floor, back])}
                fill="#c48b52"
            />
        </g>
    );
}

/** Zelkea logo on the left wall: a borderless purple square, about 1 × 1 m, with the wordmark and tagline. */
/** As far forward as the left wall appears on screen; its bottom is level with the mail shelf's top. */
const LOGO = { z: [3.55, 4.5] as [number, number], y: [-1.25, -0.3] as [number, number], purple: '#8a5aa8' };

/**
 * The logo painted on the left wall in perspective. The square is projected exactly; the text uses
 * the wall's perspective at the logo's centre (an affine approximation, fine at this size).
 */
function WallLogo() {
    const wall = -ROOM.halfWidth;
    const [z0, z1] = LOGO.z;
    const [top, bottom] = LOGO.y;
    const centre: Point3 = [wall, (top + bottom) / 2, (z0 + z1) / 2];
    // Local centimetres: u runs along the wall into the room, v runs down.
    const [cx, cy] = project(centre);
    const [ux, uy] = project([wall, centre[1], centre[2] + 0.01]);
    const [vx, vy] = project([wall, centre[1] + 0.01, centre[2]]);
    const [a, b, c, d] = [ux - cx, uy - cy, vx - cx, vy - cy];
    const matrix = `matrix(${a} ${b} ${c} ${d} ${cx - 50 * a - 50 * c} ${cy - 50 * b - 50 * d})`;
    return (
        <g>
            <polygon
                points={points([wall, top, z0], [wall, top, z1], [wall, bottom, z1], [wall, bottom, z0])}
                fill={LOGO.purple}
                stroke="none"
            />
            <g transform={matrix} fill="#ffffff" fontFamily="'Helvetica Neue', Arial, sans-serif" textAnchor="middle">
                <text x={50} y={56} fontSize={24} fontWeight={600}>
                    zelkea
                </text>
                <text x={50} y={72} fontSize={7.8} fontWeight={600}>
                    Ideas, engineered.
                </text>
            </g>
        </g>
    );
}

/** The back wall's outline and the edges running from its corners towards the viewer. */
function RoomEdges() {
    const { floor, ceiling, halfWidth: w, back, near } = ROOM;
    const corners: [number, number, number][] = [
        [-w, ceiling, near],
        [w, ceiling, near],
        [w, floor, near],
        [-w, floor, near],
    ];
    return (
        <g>
            <polygon points={points(...corners.map(([x, y]): Point3 => [x, y, back]))} />
            {corners.map(([x, y, z]) => (
                <path key={`${x}${y}`} d={line([x, y, back], [x, y, z])} />
            ))}
        </g>
    );
}

/** Edges of the ceiling slab around the void: its front face behind the void and its side face on the right. */
function SlabEdges() {
    const { ceiling } = ROOM;
    const [x0, x1] = VOID.x;
    const [, z1] = VOID.z;
    return (
        <g strokeWidth={3}>
            <polygon
                points={points([x0, UPPER.floor, z1], [x1, UPPER.floor, z1], [x1, ceiling, z1], [x0, ceiling, z1])}
                fill="#26272b"
            />
            <polygon points={onPlaneX(x1, [0.6, z1], [UPPER.floor, ceiling])} fill="#26272b" />
            <polygon points={onPlaneX(x0, [0.6, z1], [UPPER.floor, ceiling])} fill="#26272b" />
            {/* Far edge of the shaft hole, mostly hidden behind the tube */}
            <polygon
                points={points(
                    [SHAFT_HOLE.x[0], UPPER.floor, SHAFT_HOLE.z[1]],
                    [ROOM.halfWidth, UPPER.floor, SHAFT_HOLE.z[1]],
                    [ROOM.halfWidth, ceiling, SHAFT_HOLE.z[1]],
                    [SHAFT_HOLE.x[0], ceiling, SHAFT_HOLE.z[1]],
                )}
                fill="#26272b"
            />
        </g>
    );
}

/**
 * The first floor, seen through the void: white walls, a dark steel-deck ceiling with silver ducts,
 * round disc lamps, the IT desk drawers and the railing along the void's edges.
 */
function UpperFloor() {
    const { halfWidth: w, back, near } = ROOM;
    const [x0, x1] = VOID.x;
    const [, z1] = VOID.z;
    return (
        <g>
            <g filter="url(#wash)" opacity={0.9}>
                <polygon
                    points={points(
                        [-w, UPPER.ceiling, near],
                        [w, UPPER.ceiling, near],
                        [w, UPPER.ceiling, back],
                        [-w, UPPER.ceiling, back],
                    )}
                    fill="#3a3b40"
                />
                <polygon
                    points={points(
                        [-w, UPPER.ceiling, near],
                        [-w, UPPER.ceiling, back],
                        [-w, ROOM.ceiling, back],
                        [-w, ROOM.ceiling, near],
                    )}
                    fill="#eceeef"
                />
                <polygon
                    points={points(
                        [-w, UPPER.ceiling, back],
                        [w, UPPER.ceiling, back],
                        [w, UPPER.floor, back],
                        [-w, UPPER.floor, back],
                    )}
                    fill="#e4e6e8"
                />
                <polygon
                    points={points(
                        [w, UPPER.ceiling, near],
                        [w, UPPER.ceiling, back],
                        [w, ROOM.ceiling, back],
                        [w, ROOM.ceiling, near],
                    )}
                    fill="#d3d6da"
                />
            </g>
            <g
                filter="url(#hand-drawn)"
                fill="none"
                stroke={INK}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d={line([-w, UPPER.ceiling, back], [-w, UPPER.ceiling, near])} />
                <UpperCeilingDucts />
                <GlassRooms />
                <ItDesk />
                {[
                    { x: -1.6, z: 3.2 },
                    { x: -0.5, z: 4.6 },
                    { x: -1.8, z: 6.2 },
                ].map(({ x, z }) => (
                    <DiscLamp key={`${x}-${z}`} x={x} z={z} />
                ))}
                <Fence from={[x0, z1 + 0.05]} to={[x1, z1 + 0.05]} base={UPPER.floor} />
                {/* Railing along the aisle in front of the glass rooms */}
                <Fence from={[x0 - 0.05, 1.0]} to={[x0 - 0.05, z1]} base={UPPER.floor} />
                <Fence from={[x1 + 0.05, 1.0]} to={[x1 + 0.05, z1]} base={UPPER.floor} />
            </g>
        </g>
    );
}

/** Black columns along the glass room fronts, each with a vertical light tube: z of their front edge. */
const ROOM_COLUMNS = [1.2, 3.4, 5.6, 7.8, 10.0, 12.2];

/**
 * Glass meeting rooms on the first floor, along its left side: black columns with vertical light
 * tubes, black-framed glass fronts with curtains behind, a door in every other room. Their fronts
 * face the void, behind an aisle with a railing along the void's edge.
 */
function GlassRooms() {
    /** Glass fronts stand 1.1 m back from the void edge, behind the aisle. */
    const front = VOID.x[0] - 1.1;
    const glassTop = UPPER.ceiling + 0.8;
    const columnDepth = 0.35;
    const rooms = ROOM_COLUMNS.slice(0, -1).map((z, i) => ({
        z0: z + columnDepth,
        z1: ROOM_COLUMNS[i + 1],
        door: i % 2 === 0,
    }));
    return (
        <g>
            {/* White header above the glass */}
            <polygon
                points={onPlaneX(front, [0.8, ROOM.back], [UPPER.ceiling, glassTop])}
                fill="#eceeef"
                strokeWidth={2}
            />
            {rooms.map(({ z0, z1, door }) => {
                const length = z1 - z0;
                const curtain: [number, number] = [z0 + 0.1, z0 + length * 0.55];
                const folds = [0.2, 0.4, 0.6, 0.8].map((t) => curtain[0] + (curtain[1] - curtain[0]) * t);
                return (
                    <g key={z0}>
                        <polygon
                            points={onPlaneX(front, [z0, z1], [glassTop, UPPER.floor])}
                            fill="#c9d6dc"
                            opacity={0.9}
                            strokeWidth={3}
                        />
                        <polygon
                            points={onPlaneX(front - 0.1, curtain, [glassTop + 0.1, UPPER.floor])}
                            fill="#e8e0cc"
                            strokeWidth={1.5}
                        />
                        <g strokeWidth={1} stroke="#b8ab8c">
                            {folds.map((z) => (
                                <path
                                    key={z}
                                    d={line([front - 0.1, glassTop + 0.1, z], [front - 0.1, UPPER.floor, z])}
                                />
                            ))}
                        </g>
                        {/* Black mullion in the middle and a door near the far column */}
                        <path
                            d={line([front, glassTop, z0 + length * 0.6], [front, UPPER.floor, z0 + length * 0.6])}
                            stroke="#26272b"
                            strokeWidth={4}
                        />
                        {door && (
                            <g stroke="#26272b">
                                <polygon
                                    points={onPlaneX(front, [z1 - 1.0, z1 - 0.1], [UPPER.floor - 2.2, UPPER.floor])}
                                    fill="#b9c8cf"
                                    strokeWidth={4}
                                />
                                <path
                                    d={line(
                                        [front, UPPER.floor - 1.0, z1 - 0.9],
                                        [front, UPPER.floor - 1.25, z1 - 0.9],
                                    )}
                                    strokeWidth={4}
                                />
                            </g>
                        )}
                    </g>
                );
            })}
            {ROOM_COLUMNS.map((z) => (
                <g key={z}>
                    <polygon
                        points={onPlaneX(front + 0.02, [z, z + columnDepth], [UPPER.ceiling, UPPER.floor])}
                        fill="#2b2b30"
                        strokeWidth={2}
                    />
                    {/* Vertical light tube with a soft glow */}
                    <path
                        d={line(
                            [front + 0.05, UPPER.floor - 0.7, z + 0.17],
                            [front + 0.05, UPPER.floor - 2.3, z + 0.17],
                        )}
                        stroke="#fff6d6"
                        strokeWidth={(F * 0.12) / z}
                        filter="url(#soft-light)"
                        opacity={0.8}
                    />
                    <path
                        d={line(
                            [front + 0.05, UPPER.floor - 0.7, z + 0.17],
                            [front + 0.05, UPPER.floor - 2.3, z + 0.17],
                        )}
                        stroke="#ffffff"
                        strokeWidth={(F * 0.04) / z}
                    />
                </g>
            ))}
        </g>
    );
}

/** Silver ducts and cable trays running along the first floor's steel-deck ceiling. */
function UpperCeilingDucts() {
    const { back } = ROOM;
    return (
        <g>
            <g strokeWidth={1.5} stroke="#26272b" opacity={0.6}>
                {[-3.8, -3.4, -3.0, -2.6, -2.2, -1.8, -1.4, -1.0, -0.6, -0.2, 0.2].map((x) => (
                    <path key={x} d={line([x, UPPER.ceiling, 0.8], [x, UPPER.ceiling, back])} />
                ))}
            </g>
            {[
                { x: -1.9, top: UPPER.ceiling + 0.15, bottom: UPPER.ceiling + 0.45 },
                { x: -0.9, top: UPPER.ceiling + 0.2, bottom: UPPER.ceiling + 0.4 },
            ].map(({ x, top, bottom }) => (
                <polygon
                    key={x}
                    points={points([x, top, 0.8], [x, top, back], [x, bottom, back], [x, bottom, 0.8])}
                    fill="#c2c6cc"
                    strokeWidth={2}
                />
            ))}
        </g>
    );
}

/** Round white disc lamp with a spot underneath, hanging from the first floor's ceiling. */
function DiscLamp({ x, z }: { x: number; z: number }) {
    const y = UPPER.ceiling + 1.2;
    const disc = horizontalCircle(x, y, z, 0.35);
    const spot = horizontalCircle(x, y + 0.08, z, 0.06);
    return (
        <g>
            <path d={line([x, UPPER.ceiling, z], [x, y, z])} strokeWidth={2} />
            <ellipse {...disc} fill="#f3f1ec" strokeWidth={2} />
            <ellipse {...spot} fill="#fff1b8" strokeWidth={1.5} />
        </g>
    );
}

/** The IT desk on the first floor: a row of white drawer cabinets just behind the railing. */
function ItDesk() {
    const z = VOID.z[1] + 0.5;
    const cabinets = [-2.1, -1.5, -0.9, -0.3];
    return (
        <g>
            {cabinets.map((x0) => (
                <g key={x0}>
                    <Box
                        x={[x0, x0 + 0.58]}
                        y={[UPPER.floor - 0.8, UPPER.floor]}
                        z={[z, z + 0.6]}
                        fill="#f3f1ec"
                        sideFill="#dedbd2"
                    />
                    <OnFace at={[x0, UPPER.floor, z]}>
                        {[-60, -40, -20].map((y) => (
                            <g key={y}>
                                <path d={`M 0 ${y} L 58 ${y}`} strokeWidth={1.5} />
                                <path d={`M 22 ${y - 10} L 36 ${y - 10}`} strokeWidth={3} />
                            </g>
                        ))}
                    </OnFace>
                </g>
            ))}
            {/* Monitor on the desk top */}
            <Box
                x={[-1.4, -0.9]}
                y={[UPPER.floor - 1.15, UPPER.floor - 0.82]}
                z={[z + 0.3, z + 0.35]}
                fill="#2b2d42"
                sideFill="#1d1f30"
            />
        </g>
    );
}

/** Oak floor boards/** Oak floor boards running into the room, with staggered end joints. */
function OakFloor() {
    const { floor, halfWidth: w, back } = ROOM;
    const boards = Array.from({ length: Math.round((2 * w) / 0.2) - 1 }, (_, i) => -w + 0.2 * (i + 1));
    return (
        <g strokeWidth={1.5} stroke="#8a5a30" opacity={0.55}>
            {boards.map((x) => (
                <path key={x} d={`M ${project([x, floor, 0.5]).join(' ')} L ${project([x, floor, back]).join(' ')}`} />
            ))}
            {boards.map((x, i) =>
                [1.4, 2.6, 4.2, 6.2, 8.6, 11.4].map((z) => {
                    const joint = z + (i % 3) * 0.45;
                    return (
                        <path
                            key={`${x}-${z}`}
                            d={`M ${project([x, floor, joint]).join(' ')} L ${project([x + 0.2, floor, joint]).join(' ')}`}
                        />
                    );
                }),
            )}
        </g>
    );
}

/** Ellipse of a horizontal circle (radius r metres) centred at (x, y, z), as seen from the eye. */
function horizontalCircle(x: number, y: number, z: number, r: number) {
    const [cx] = project([x, y, z]);
    const [, nearY] = project([x, y, z - r]);
    const [, farY] = project([x, y, z + r]);
    return { cx, cy: (nearY + farY) / 2, rx: (F * r) / z, ry: Math.abs(nearY - farY) / 2 };
}

/** Depth ranges where a ceiling slat at x exists: it is interrupted by the void and the atrium. */
function slatSegments(x: number): [number, number][] {
    const { back } = ROOM;
    if (x > VOID.x[0] && x < VOID.x[1]) {
        return [[VOID.z[1], back]];
    }
    if (x > SHAFT_HOLE.x[0]) {
        return [
            [0.6, SHAFT_HOLE.z[0]],
            [SHAFT_HOLE.z[1], back],
        ];
    }
    return [[0.6, back]];
}

/** Beam pieces across the room at depth z, interrupted by the void and the atrium. */
function beamSpans(z: number): [number, number][] {
    const w = ROOM.halfWidth;
    const cuts: [number, number][] = [];
    if (z < VOID.z[1]) {
        cuts.push(VOID.x);
    }
    if (z > SHAFT_HOLE.z[0] && z < SHAFT_HOLE.z[1]) {
        cuts.push(SHAFT_HOLE.x);
    }
    const spans: [number, number][] = [];
    let start = -w;
    for (const [a, b] of cuts) {
        spans.push([start, a]);
        start = b;
    }
    if (start < w) {
        spans.push([start, w]);
    }
    return spans;
}

/** Silver sprinkler pipe hanging under the ceiling, running into the room: centre x/y and radius in metres. */
const PIPE = { x: 1.1, y: ROOM.ceiling + 0.37, r: 0.07, z: [0.8, ROOM.back] as [number, number] };

/** Points on the pipe's cross-section circle at angle `a` (0 = +x, π/2 = down), at depth z. */
function pipePoint(a: number, z: number, r = PIPE.r): Point3 {
    return [PIPE.x + r * Math.cos(a), PIPE.y + r * Math.sin(a), z];
}

/** Angles of the half of the pipe facing the eye, split into strips for shading. */
function visibleArc(): number[] {
    // Direction from the pipe's axis towards the eye, in the cross-section plane.
    const towardsEye = Math.atan2(-PIPE.y, -PIPE.x);
    return Array.from({ length: 9 }, (_, i) => towardsEye - Math.PI / 2 + (i * Math.PI) / 8);
}

/** A round section of the pipe (or a clamp ring around it) between two depths. */
function PipeSection({
    z: [z0, z1],
    r: radius,
    light,
    dark,
}: {
    z: [number, number];
    r?: number;
    light: string;
    dark: string;
}) {
    // A default inside the destructuring would make React Compiler skip this component.
    const r = radius ?? PIPE.r;
    const arc = visibleArc();
    return (
        <g>
            {arc.slice(0, -1).map((a, i) => {
                const b = arc[i + 1];
                // Lit from above and below by the room: brighter towards the top, darker at the bottom.
                const shade = Math.sin((a + b) / 2) > 0.35 ? dark : light;
                return (
                    <polygon
                        key={a}
                        points={points(
                            pipePoint(a, z0, r),
                            pipePoint(a, z1, r),
                            pipePoint(b, z1, r),
                            pipePoint(b, z0, r),
                        )}
                        fill={shade}
                        stroke={shade}
                        strokeWidth={0.5}
                    />
                );
            })}
            {/* Silhouette edges */}
            <path d={line(pipePoint(arc[0], z0, r), pipePoint(arc[0], z1, r))} strokeWidth={2.5} />
            <path d={line(pipePoint(arc.at(-1)!, z0, r), pipePoint(arc.at(-1)!, z1, r))} strokeWidth={2.5} />
        </g>
    );
}

/** The sprinkler above the janitor, on a branch pipe: where the hack makes it leak. */
const LEAK = { x: 2.45, z: 5.25, top: PIPE.y + 0.03 };

/**
 * Pendant sprinkler head hanging from `top` at (x, z): drop pipe, red glass bulb and deflector plate.
 * Normally dry; only the hack makes the one above the janitor leak.
 */
function Sprinkler({ x, z, top }: { x: number; z: number; top: number }) {
    const deflector = horizontalCircle(x, top + 0.13, z, 0.035);
    const [bx, by] = project([x, top + 0.09, z]);
    return (
        <g>
            <path d={line([x, top, z], [x, top + 0.12, z])} stroke="#8a8f96" strokeWidth={Math.max(2, 18 / z)} />
            <ellipse
                cx={bx}
                cy={by}
                rx={Math.max(1.5, 7 / z)}
                ry={Math.max(2.5, 12 / z)}
                fill="#e0473a"
                strokeWidth={1}
            />
            <ellipse {...deflector} ry={Math.max(deflector.ry, 1.5)} fill="#c2c6cc" strokeWidth={1.5} />
        </g>
    );
}

/** Water dripping from the leaking sprinkler down to the floor. */
function WaterDrops() {
    const [x, y] = project([LEAK.x, LEAK.top + 0.16, LEAK.z]);
    const [, floorY] = project([LEAK.x, ROOM.floor, LEAK.z]);
    return (
        <g fill="#9fd3ea" strokeWidth={1.2} pointerEvents="none">
            {[0, 0.23, 0.46].map((delay) => (
                <path
                    key={delay}
                    d={`M ${x} ${y - 5} Q ${x + 3.5} ${y + 1} ${x} ${y + 3} Q ${x - 3.5} ${y + 1} ${x} ${y - 5} Z`}
                    className="motion-safe:animate-drip"
                    // The fall distance goes into a CSS variable read by the `drip` keyframes.
                    style={{ '--fall': `${floorY - y}px`, animationDelay: `${delay}s` } as CSSProperties}
                />
            ))}
        </g>
    );
}

/** The small water pond under the leaking sprinkler: spreading while it drips, shrinking while wiped. */
function WaterPond({ drying }: { drying: boolean }) {
    const pond = horizontalCircle(LEAK.x, ROOM.floor, LEAK.z, 0.28);
    const side = horizontalCircle(LEAK.x - 0.15, ROOM.floor, LEAK.z - 0.1, 0.15);
    return (
        <g
            className={drying ? 'motion-safe:animate-dry' : 'motion-safe:animate-puddle'}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            pointerEvents="none"
        >
            <ellipse {...pond} fill="#bfe3f2" strokeWidth={1.5} />
            <ellipse {...side} fill="#bfe3f2" strokeWidth={1.5} />
            <ellipse {...pond} rx={pond.rx - 1.5} ry={Math.max(0, pond.ry - 1.5)} fill="#bfe3f2" stroke="none" />
        </g>
    );
}

/** The sprinkler pipe: a round silver pipe on hangers, red clamps and sprinkler heads. */
function SprinklerPipe() {
    const { ceiling } = ROOM;
    const [z0, z1] = PIPE.z;
    return (
        <g>
            {/* Hangers up to the ceiling */}
            <g strokeWidth={2}>
                {[1.6, 3.0, 4.6, 7.0, 10.0].map((z) => (
                    <path key={z} d={line([PIPE.x, ceiling, z + 0.04], [PIPE.x, PIPE.y - PIPE.r, z + 0.04])} />
                ))}
            </g>
            <PipeSection z={[z0, z1]} light="#d4d8dd" dark="#9aa0a7" />
            {[1.6, 3.0, 4.6, 7.0, 10.0].map((z) => (
                <PipeSection key={z} z={[z, z + 0.08]} r={PIPE.r + 0.02} light="#d9483a" dark="#a8302a" />
            ))}
            {[2.3, 3.8, 8.5, 11.5].map((z) => (
                <Sprinkler key={z} x={PIPE.x} z={z} top={PIPE.y + PIPE.r} />
            ))}
            {/* Branch pipe to the sprinkler above the janitor */}
            <polygon
                points={points(
                    [PIPE.x, LEAK.top - 0.06, LEAK.z],
                    [LEAK.x + 0.03, LEAK.top - 0.06, LEAK.z],
                    [LEAK.x + 0.03, LEAK.top, LEAK.z],
                    [PIPE.x, LEAK.top, LEAK.z],
                )}
                fill="#c2c6cc"
                strokeWidth={2}
            />
            <Sprinkler x={LEAK.x} z={LEAK.z} top={LEAK.top} />
        </g>
    );
}

/** Open ceiling: dark wood slats, black steel beams, the sprinkler pipe and pendant lights. */
function OpenCeiling({ flickering }: { flickering: boolean }) {
    const { ceiling, halfWidth: w } = ROOM;
    const slats = Array.from({ length: 27 }, (_, i) => -w + 0.3 * (i + 1));
    // Ceiling details only exist outside the void.
    const beams = [2.2, 3.7, 5.3, 7.2, 9.6, 12.4];
    const beamBottom = ceiling + 0.22;
    const pendants = [
        { x: 0.75, z: 3.0 },
        { x: 0.8, z: 5.0 },
        // Under the ceiling strip on the left, below the glass rooms
        { x: -3.3, z: 5.0 },
        { x: -3.3, z: 6.8 },
        { x: -3.2, z: 8.6 },
        { x: 0.6, z: 6.2 },
        { x: -1.0, z: 9.0 },
        { x: 1.6, z: 11.5 },
    ];
    return (
        <g>
            <g strokeWidth={1.5} stroke="#3b2a1e" opacity={0.7}>
                {slats.map((x) => (
                    <g key={x}>
                        {slatSegments(x).map(([za, zb]) => (
                            <path key={za} d={line([x, ceiling, za], [x, ceiling, zb])} />
                        ))}
                    </g>
                ))}
            </g>
            {beams.map((z) => (
                <g key={z} strokeWidth={Math.max(1.5, 8 / z)}>
                    {beamSpans(z).map(([xa, xb]) => (
                        <g key={xa}>
                            <polygon
                                points={points(
                                    [xa, beamBottom, z],
                                    [xb, beamBottom, z],
                                    [xb, beamBottom, z + 0.25],
                                    [xa, beamBottom, z + 0.25],
                                )}
                                fill="#3a3a40"
                            />
                            <polygon
                                points={points(
                                    [xa, ceiling, z],
                                    [xb, ceiling, z],
                                    [xb, beamBottom, z],
                                    [xa, beamBottom, z],
                                )}
                                fill="#2b2b30"
                            />
                        </g>
                    ))}
                </g>
            ))}
            <SprinklerPipe />
            {pendants.map(({ x, z }, index) => {
                const glow = horizontalCircle(x, -0.7, z + 0.1, 0.45);
                // Alternate pendants flicker out of step with each other.
                const flicker = index % 2 === 0 ? 'motion-safe:animate-flicker-a' : 'motion-safe:animate-flicker-b';
                return (
                    <g key={x}>
                        <path
                            d={`M ${project([x, ceiling, z + 0.1]).join(' ')} L ${project([x, -0.95, z + 0.1]).join(' ')}`}
                            strokeWidth={2}
                        />
                        <ellipse
                            {...glow}
                            cy={glow.cy + glow.ry}
                            fill="#fff1b8"
                            stroke="none"
                            filter="url(#soft-light)"
                            opacity={0.7}
                            className={flickering ? flicker : undefined}
                        />
                        <Box
                            x={[x - 0.1, x + 0.1]}
                            y={[-0.95, -0.75]}
                            z={[z, z + 0.2]}
                            fill="#1f1f22"
                            sideFill="#2e2e33"
                        />
                    </g>
                );
            })}
        </g>
    );
}

type BoxProps = {
    x: [left: number, right: number];
    y: [top: number, bottom: number];
    z: [front: number, back: number];
    fill: string;
    sideFill: string;
    topFill?: string;
};

/** A box in the room: its front, plus the side and top faces that are visible from the eye. */
function Box({ x: [x0, x1], y: [top, bottom], z: [front, back], fill, sideFill, topFill: topFillProp }: BoxProps) {
    // Defaults inside the destructuring would make React Compiler skip this component.
    const topFill = topFillProp ?? fill;
    // Lines get thinner with distance, like the drawing gets finer far away.
    const strokeWidth = Math.min(4, Math.max(1.5, 12 / front));
    const sideX = x1 < 0 ? x1 : x0 > 0 ? x0 : undefined;
    return (
        <g strokeWidth={strokeWidth}>
            {sideX !== undefined && (
                <polygon
                    points={points(
                        [sideX, top, front],
                        [sideX, top, back],
                        [sideX, bottom, back],
                        [sideX, bottom, front],
                    )}
                    fill={sideFill}
                />
            )}
            {top > 0 && (
                <polygon
                    points={points([x0, top, front], [x1, top, front], [x1, top, back], [x0, top, back])}
                    fill={topFill}
                />
            )}
            <polygon
                points={points([x0, top, front], [x1, top, front], [x1, bottom, front], [x0, bottom, front])}
                fill={fill}
            />
        </g>
    );
}

/**
 * Places details drawn in centimetres on a front face: the origin is the face's bottom-left
 * corner `at`, y grows downwards (so details sit at negative y). Strokes scale with distance.
 */
function OnFace({ at, children }: { at: Point3; children: ReactNode }) {
    const [x, y] = project(at);
    const scale = F / at[2] / 100;
    return (
        <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth={2}>
            {children}
        </g>
    );
}

/** Screen colour per terminal state: blue desktop, dark console, dark console with the tick, off. */
const TERMINAL_SCREEN_FILL: Record<TerminalScreen, string> = {
    on: '#3d5a73',
    busy: '#10241a',
    done: '#10241a',
    off: '#111214',
};

/** Terminal: a monitor and keyboard on a small desk, front left. */
function Terminal({ screen }: { screen: TerminalScreen }) {
    const [x0, x1] = [-3.7, -2.95];
    const z = FRONT_LINE;
    return (
        <g>
            <Box x={[x0, x1]} y={[0.85, 1.6]} z={[z, z + 0.6]} fill="#e9e4d8" sideFill="#d6cfc0" topFill="#fbfaf5" />
            <OnFace at={[x0, 1.6, z]}>
                <path d="M 40 0 L 40 -75 M 6 -55 L 34 -55" strokeWidth={1.5} />
            </OnFace>
            {/* Keyboard on the desk top */}
            <polygon
                points={points(
                    [x0 + 0.12, 0.85, z + 0.07],
                    [x1 - 0.15, 0.85, z + 0.07],
                    [x1 - 0.15, 0.85, z + 0.22],
                    [x0 + 0.12, 0.85, z + 0.22],
                )}
                fill="#d9d9cf"
                strokeWidth={2}
            />
            {/* Monitor stand and screen */}
            <path d={line([x0 + 0.4, 0.85, z + 0.38], [x0 + 0.4, 0.74, z + 0.38])} strokeWidth={6} />
            <Box x={[x0 + 0.1, x0 + 0.7]} y={[0.35, 0.75]} z={[z + 0.32, z + 0.38]} fill="#2b2d42" sideFill="#1d1f30" />
            <OnFace at={[x0 + 0.1, 0.75, z + 0.32]}>
                <rect x={3} y={-37} width={54} height={34} rx={1} fill={TERMINAL_SCREEN_FILL[screen]} strokeWidth={1} />
                {/* While hacking: green command lines and a blinking cursor */}
                {screen === 'busy' && (
                    <g stroke="#5fd38a" strokeWidth={1.5}>
                        <path d="M 7 -31 H 40 M 7 -25 H 30 M 7 -19 H 46 M 7 -13 H 22" />
                        <path d="M 25 -13 H 29" strokeWidth={2.5} className="motion-safe:animate-pulse" />
                    </g>
                )}
                {/* Done: a green tick, before the screen goes dark */}
                {screen === 'done' && (
                    <g stroke="#5fd38a">
                        <path d="M 18 -21 L 26 -13 L 42 -30" strokeWidth={4} />
                        <text
                            x={30}
                            y={-6}
                            textAnchor="middle"
                            fontFamily="'Patrick Hand', sans-serif"
                            fontSize={6}
                            fill="#5fd38a"
                            stroke="none"
                        >
                            done
                        </text>
                    </g>
                )}
            </OnFace>
        </g>
    );
}

/** The printer's position: left/right edges and the height of its top, in metres. */
const PRINTER = { x: [-2.85, -2.05] as [number, number], top: 0.6 };

/** Where printer bubbles point: the middle of the printer's top front edge. */
const PRINTER_TIP = (() => {
    const [x, y] = project([(PRINTER.x[0] + PRINTER.x[1]) / 2, PRINTER.top, FRONT_LINE]);
    return { x, y };
})();

/** Multifunction printer with its scanner lid open, between the terminal and the mailbox shelf. Clickable. */
function Printer({ onActivate }: { onActivate: () => void }) {
    const [x0, x1] = PRINTER.x;
    const z = FRONT_LINE;
    // Outline around the front, the open lid and the visible side, for the hit area and focus outline.
    const outline = points(
        [x0, 1.6, z],
        [x1, 1.6, z],
        [x1, 1.6, z + 0.65],
        [x1, -0.02, z + 0.82],
        [x0, -0.02, z + 0.82],
        [x0, 0.6, z],
    );
    return (
        <Clickable label="Printer" onActivate={onActivate} outline={outline} outlineWidth={4}>
            <Box x={[x0, x1]} y={[0.6, 1.6]} z={[z, z + 0.65]} fill="#ecebe6" sideFill="#d6d5cf" topFill="#f3f2ee" />
            {/* Scanner glass on top and the lid, hinged at the back */}
            <polygon
                points={points(
                    [x0 + 0.08, 0.6, z + 0.08],
                    [x1 - 0.08, 0.6, z + 0.08],
                    [x1 - 0.08, 0.6, z + 0.55],
                    [x0 + 0.08, 0.6, z + 0.55],
                )}
                fill="#c4e1f2"
                strokeWidth={2}
            />
            <polygon
                points={points([x0, 0.6, z + 0.65], [x1, 0.6, z + 0.65], [x1, -0.02, z + 0.82], [x0, -0.02, z + 0.82])}
                fill="#d4d4cf"
                strokeWidth={3}
            />
            <OnFace at={[x0, 1.6, z]}>
                {/* Output slot, display, status LED and paper drawers */}
                <path d="M 8 -80 L 50 -80" strokeWidth={3} />
                <rect x={56} y={-93} width={18} height={10} rx={1} fill="#3d5a73" strokeWidth={1} />
                <circle cx={69} cy={-76} r={1.8} fill="#5fd38a" stroke="none" />
                <path d="M 0 -52 L 80 -52 M 0 -24 L 80 -24" strokeWidth={1.5} />
                <path d="M 31 -40 L 49 -40 M 31 -12 L 49 -12" strokeWidth={2} />
            </OnFace>
        </Clickable>
    );
}

/** The printed page on the floor in front of the printer: A4, turned 25° on the floor. */
const PAGE = { x: -2.2, z: 2.3, width: 0.21, length: 0.297, angle: (25 * Math.PI) / 180 };

/** A corner of the page on the floor; u and v run from −0.5 to 0.5 across its width and length. */
function pageCorner(u: number, v: number): Point3 {
    const [du, dv] = [u * PAGE.width, v * PAGE.length];
    const { angle } = PAGE;
    return [
        PAGE.x + du * Math.cos(angle) - dv * Math.sin(angle),
        ROOM.floor,
        PAGE.z + du * Math.sin(angle) + dv * Math.cos(angle),
    ];
}

/** Where the page's bubble points: its right-hand corner on screen. */
const PAGE_TIP = (() => {
    const [x, y] = project(pageCorner(0.5, -0.5));
    return { x, y };
})();

/** Where the page leaves the printer: the output slot on its front. */
const SLOT = (() => {
    const [x, y] = project([PRINTER.x[0] + 0.29, ROOM.floor - 0.8, FRONT_LINE]);
    return { x, y };
})();

/** Page content in centimetres (21 × 29.7): a little floor plan with the F&C room crossed in red. */
function PageContent() {
    return (
        <g strokeLinecap="round">
            <rect x={0} y={0} width={21} height={29.7} fill="#ffffff" stroke={INK} strokeWidth={0.6} />
            <path
                d="M 3 3 H 18 V 18 H 3 Z M 3 10 H 18 M 10 3 V 18 M 14 10 V 18"
                stroke="#6b6b6b"
                strokeWidth={0.5}
                fill="none"
            />
            <path d="M 14.8 11 L 17.2 17 M 17.2 11 L 14.8 17" stroke="#e0473a" strokeWidth={0.9} />
            <path d="M 3 21.5 H 15 M 3 24 H 18 M 3 26.5 H 12" stroke="#9a9a9a" strokeWidth={0.5} />
        </g>
    );
}

/** The page coming out of the printer and fluttering down to the floor; calls `onLanded` when it is down. */
function FlyingPage({ onLanded }: { onLanded: () => void }) {
    const ref = useRef<SVGGElement>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const [ex, ey] = project([PAGE.x, ROOM.floor, PAGE.z]);
        const [dx, dy] = [ex - SLOT.x, ey - SLOT.y];
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Pushed out of the slot, then swinging from side to side while it falls, flattening as it lands.
        const animation = element.animate(
            [
                { transform: 'translate(0px, 0px) rotate(0deg) scale(0.3, 0.3)', opacity: 0 },
                { transform: 'translate(6px, -12px) rotate(-6deg) scale(1, 1)', opacity: 1, offset: 0.18 },
                { transform: `translate(${dx + 70}px, ${dy * 0.35}px) rotate(32deg) scale(1, 0.85)`, offset: 0.45 },
                { transform: `translate(${dx - 50}px, ${dy * 0.7}px) rotate(-24deg) scale(1, 0.7)`, offset: 0.72 },
                { transform: `translate(${dx}px, ${dy}px) rotate(25deg) scale(1, 0.35)`, offset: 1 },
            ],
            { duration: reduceMotion ? 1 : PRINT_MS, easing: 'ease-in-out', fill: 'forwards' },
        );
        // Cancelling (unmount) rejects `finished`; only a real landing counts.
        animation.finished.then(onLanded, () => undefined);
        return () => animation.cancel();
    }, [onLanded]);
    const scale = 2.2;
    return (
        <g
            ref={ref}
            style={{ transformBox: 'view-box', transformOrigin: `${SLOT.x}px ${SLOT.y}px` }}
            pointerEvents="none"
        >
            <g transform={`translate(${SLOT.x - 10.5 * scale} ${SLOT.y - 14.85 * scale}) scale(${scale})`}>
                <PageContent />
            </g>
        </g>
    );
}

/** The printed page lying flat on the floor, in perspective. Clicking it shows what it says. */
function FloorPage({ onActivate }: { onActivate: () => void }) {
    const corners = [pageCorner(-0.5, -0.5), pageCorner(0.5, -0.5), pageCorner(0.5, 0.5), pageCorner(-0.5, 0.5)];
    // Affine map of the page's centimetres onto the floor (close enough for a page this small).
    const [o, u, v] = [project(corners[0]), project(corners[1]), project(corners[3])];
    const matrix = `matrix(${(u[0] - o[0]) / 21} ${(u[1] - o[1]) / 21} ${(v[0] - o[0]) / 29.7} ${(v[1] - o[1]) / 29.7} ${o[0]} ${o[1]})`;
    return (
        <Clickable label="Printed page" onActivate={onActivate} outline={points(...corners)} outlineWidth={3}>
            <g transform={matrix}>
                <PageContent />
            </g>
        </Clickable>
    );
}

/** White mailbox shelf, 190 × 190 cm: 4 columns of 3 slots above an open bottom compartment with 2 package cells. */
const SHELF = {
    x: [-1.95, -0.05] as [number, number],
    z: FRONT_LINE,
    width: 190,
    height: 190,
    columns: 4,
    rows: 3,
    /** Height of the slot section, measured from the top. */
    slotsHeight: 125,
    frame: 2.5,
};

/** Slots with an orange name tag strip, as on the real shelf: `column-row`. */
const ORANGE_TAGS = new Set(['0-2', '2-1', '3-0']);

/** Inner opening of a slot, in the shelf's centimetre coordinates (origin bottom-left). */
function slot(column: number, row: number) {
    const columnWidth = SHELF.width / SHELF.columns;
    const rowHeight = (SHELF.slotsHeight - SHELF.frame) / SHELF.rows;
    return {
        x: column * columnWidth + SHELF.frame,
        y: -SHELF.height + SHELF.frame + row * rowHeight,
        width: columnWidth - 2 * SHELF.frame,
        height: rowHeight - 2,
    };
}

/** The two cells of the open compartment below the slots. */
function bottomCell(index: 0 | 1) {
    const top = -SHELF.height + SHELF.slotsHeight + 1;
    const half = SHELF.width / 2;
    return { x: index * half + SHELF.frame, y: top, width: half - 2 * SHELF.frame, height: -SHELF.frame - top };
}

function MailboxShelf({ children }: { children?: ReactNode }) {
    const { x: shelfX, z: shelfZ } = SHELF;
    const slots = Array.from({ length: SHELF.columns * SHELF.rows }, (_, i) => ({
        column: i % SHELF.columns,
        row: Math.floor(i / SHELF.columns),
    }));
    return (
        <g>
            <Box
                x={shelfX}
                y={[ROOM.floor - SHELF.height / 100, ROOM.floor]}
                z={[shelfZ, shelfZ + 0.35]}
                fill="#f6f4ee"
                sideFill="#dedbd2"
            />
            <OnFace at={[shelfX[0], ROOM.floor, shelfZ]}>
                <g strokeWidth={1}>
                    {slots.map(({ column, row }) => {
                        const { x, y, width, height } = slot(column, row);
                        const orange = ORANGE_TAGS.has(`${column}-${row}`);
                        return (
                            <g key={`${column}-${row}`}>
                                <rect x={x} y={y} width={width} height={height} fill="#e9e4d6" />
                                {/* Shadow under the shelf board above */}
                                <rect x={x} y={y} width={width} height={3} fill="#d6d0bf" stroke="none" />
                                {/* Name tag on the shelf edge below the slot */}
                                <rect x={x + 1} y={y + height} width={9} height={2} fill="#9a9a9a" stroke="none" />
                                {orange && (
                                    <rect
                                        x={x + 11}
                                        y={y + height}
                                        width={width - 12}
                                        height={2}
                                        fill="#f28c28"
                                        stroke="none"
                                    />
                                )}
                            </g>
                        );
                    })}
                    {[0, 1].map((index) => {
                        const { x, y, width, height } = bottomCell(index as 0 | 1);
                        return <rect key={index} x={x} y={y} width={width} height={height} fill="#e9e4d6" />;
                    })}
                </g>
                {children}
            </OnFace>
        </g>
    );
}

/** Screen position (viewBox) of a point given in the shelf's front-face centimetre coordinates. */
function shelfToScreen(u: number, v: number) {
    const [x, y] = project([SHELF.x[0], ROOM.floor, SHELF.z]);
    const scale = F / SHELF.z / 100;
    return { x: x + scale * u, y: y + scale * v };
}

type ShelfItemProps = {
    /** Accessible name; the owner is only revealed in the bubble. */
    label: string;
    says: ShelfText;
    onSelect: SelectMail;
    /** Item bounds in the shelf's centimetre coordinates: hit area, focus outline and bubble anchor. */
    box: { x: number; y: number; width: number; height: number };
    children: ReactNode;
};

/**
 * A clickable item in the mail shelf: click or Enter/Space shows its text in a bubble on the item's
 * side, the tail pointing at that edge; amber outline on keyboard focus.
 */
function ShelfItem({ label, says, onSelect, box, children }: ShelfItemProps) {
    const select = () => {
        const { placement } = says;
        const { x, y, width, height } = box;
        const edge: Record<Placement, [number, number]> = {
            above: [x + width / 2, y],
            below: [x + width / 2, y + height],
            left: [x, y + height / 2],
            right: [x + width, y + height / 2],
        };
        onSelect(says.text, shelfToScreen(...edge[placement]), placement);
    };
    // Hit area and focus outline a little larger than the item.
    const [x0, y0, x1, y1] = [box.x - 2, box.y - 2, box.x + box.width + 2, box.y + box.height + 2];
    return (
        <Clickable
            label={label}
            onActivate={select}
            outline={`${x0},${y0} ${x1},${y0} ${x1},${y1} ${x0},${y1}`}
            outlineWidth={1.5}
        >
            {children}
        </Clickable>
    );
}

type ClickableProps = {
    label: string;
    onActivate: () => void;
    /** Polygon points (in the current coordinate system): invisible hit area and keyboard-focus outline. */
    outline: string;
    outlineWidth: number;
    children: ReactNode;
};

/** Clickable object like the entry's door: click or Enter/Space activates it; amber outline on keyboard focus. */
function Clickable({ label, onActivate, outline, outlineWidth, children }: ClickableProps) {
    function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onActivate();
        }
    }
    return (
        <g
            role="button"
            tabIndex={0}
            aria-label={label}
            onClick={onActivate}
            onKeyDown={handleKeyDown}
            className="group cursor-pointer outline-none"
        >
            <polygon points={outline} fill="none" stroke="none" pointerEvents="all" />
            {children}
            <polygon
                points={outline}
                fill="none"
                stroke="#ffb627"
                strokeWidth={outlineWidth}
                strokeLinejoin="round"
                opacity={0}
                className="transition-opacity duration-150 group-focus-visible:opacity-90"
            />
        </g>
    );
}

/** The "écologique" cardboard box from the photo, in a slot. */
function Parcel({ says, onSelect }: { says: ShelfText; onSelect: SelectMail }) {
    const cell = slot(3, 1);
    const x = cell.x + 1.5;
    const bottom = cell.y + cell.height;
    return (
        <ShelfItem label="Parcel" says={says} onSelect={onSelect} box={{ x, y: bottom - 10, width: 24, height: 10 }}>
            <g strokeWidth={0.8}>
                <rect x={x} y={bottom - 10} width={24} height={10} fill="#c9a26b" />
                <path d={`M ${x + 2} ${bottom - 3.5} L ${x + 15} ${bottom - 3.5}`} stroke="#fbfaf5" strokeWidth={1.5} />
            </g>
        </ShelfItem>
    );
}

/** Small handwritten note marked "XXX", leaning slightly tilted in its slot, with a folded corner. */
function MarkedNote({ says, onSelect }: { says: ShelfText; onSelect: SelectMail }) {
    const cell = slot(0, 0);
    const [width, height] = [13, 16];
    const x = cell.x + (cell.width - width) / 2;
    const y = cell.y + cell.height - height;
    const fold = 3.5;
    // Tilted around its bottom-centre, as if leaning against the back of the slot.
    const tilt = `rotate(-7 ${x + width / 2} ${y + height})`;
    return (
        <ShelfItem label="Note marked XXX" says={says} onSelect={onSelect} box={{ x, y, width, height }}>
            <g transform={tilt}>
                <path
                    d={`M ${x} ${y} H ${x + width - fold} L ${x + width} ${y + fold} V ${y + height} H ${x} Z`}
                    fill="#fffdf2"
                    strokeWidth={0.8}
                />
                <path d={`M ${x + width - fold} ${y} V ${y + fold} H ${x + width}`} fill="#e9e4d6" strokeWidth={0.6} />
                <text
                    x={x + width / 2}
                    y={y + 8}
                    textAnchor="middle"
                    fontFamily="'Patrick Hand', sans-serif"
                    fontSize={4.5}
                    fill={INK}
                    stroke="none"
                >
                    XXX
                </text>
                {/* A few scribbled lines below the XXX */}
                <path
                    d={`M ${x + 2} ${y + 11} H ${x + width - 2} M ${x + 2} ${y + 13.5} H ${x + width - 4}`}
                    stroke="#9a9a9a"
                    strokeWidth={0.5}
                />
            </g>
        </ShelfItem>
    );
}

/** Pink plush bunny sitting in the open bottom compartment. */
function PinkBunny({ says, onSelect }: { says: ShelfText; onSelect: SelectMail }) {
    const cell = bottomCell(0);
    const cx = cell.x + cell.width / 2;
    const bottom = cell.y + cell.height;
    const pink = '#f4a7c3';
    // Drawn about 28 cm tall, scaled up to about 52 cm around its feet.
    const scale = 1.9;
    return (
        <ShelfItem
            label="Pink plush bunny"
            says={says}
            onSelect={onSelect}
            box={{ x: cx - 7.5 * scale, y: bottom - 28 * scale, width: 15 * scale, height: 28 * scale }}
        >
            <g strokeWidth={1} transform={`translate(${cx} ${bottom}) scale(${scale}) translate(${-cx} ${-bottom})`}>
                {/* Ears */}
                <ellipse cx={cx - 3.5} cy={bottom - 22} rx={2} ry={5.5} fill={pink} />
                <ellipse cx={cx + 3.5} cy={bottom - 22} rx={2} ry={5.5} fill={pink} />
                {/* Body and head */}
                <ellipse cx={cx} cy={bottom - 6.5} rx={6.5} ry={6} fill={pink} />
                <circle cx={cx} cy={bottom - 14.5} r={5} fill={pink} />
                {/* Feet */}
                <ellipse cx={cx - 4.5} cy={bottom - 1.5} rx={3.2} ry={1.8} fill={pink} />
                <ellipse cx={cx + 4.5} cy={bottom - 1.5} rx={3.2} ry={1.8} fill={pink} />
                {/* Face */}
                <circle cx={cx - 1.8} cy={bottom - 15.5} r={0.8} fill={INK} stroke="none" />
                <circle cx={cx + 1.8} cy={bottom - 15.5} r={0.8} fill={INK} stroke="none" />
                <path
                    d={`M ${cx - 1} ${bottom - 13} Q ${cx} ${bottom - 12} ${cx + 1} ${bottom - 13}`}
                    strokeWidth={0.6}
                />
            </g>
        </ShelfItem>
    );
}

/** A big cardboard box in the right package cell of the bottom compartment. */
function BottomParcels({ says, onSelect }: { says: ShelfText; onSelect: SelectMail }) {
    const right = bottomCell(1);
    const bottom = right.y + right.height;
    const [width, height] = [66, 52];
    const x = right.x + (right.width - width) / 2;
    return (
        <ShelfItem label="Big parcel" says={says} onSelect={onSelect} box={{ x, y: bottom - height, width, height }}>
            <g strokeWidth={1.2}>
                <rect x={x} y={bottom - height} width={width} height={height} fill="#c9a26b" />
                <path d={`M ${x} ${bottom - height + 12} L ${x + width} ${bottom - height + 12}`} stroke="#8a6a3e" />
                <rect x={x + 26} y={bottom - height + 3} width={20} height={13} fill="#fbfaf5" strokeWidth={0.8} />
            </g>
        </ShelfItem>
    );
}

/** Glass elevator tower standing against the right wall, its doors facing the room (plane x = TOWER.x[0]). */
const TOWER = { x: [3.0, ROOM.halfWidth] as [number, number], z: [4.2, 6.3] as [number, number] };

/** The door opening on the tower's side facing the room (z range), where the two door leaves slide apart. */
const DOORWAY = { z: [TOWER.z[0] + 0.65, TOWER.z[0] + 1.83] as [number, number], top: -0.56 };
const ELEVATOR_DOOR_CENTRE = (() => {
    const [x, y] = project([TOWER.x[0], (DOORWAY.top + ROOM.floor) / 2, (DOORWAY.z[0] + DOORWAY.z[1]) / 2]);
    return { x, y };
})();
/** Closed door leaves; opening slides each one by up to `DOOR_SLIDE` into the portal. */
const DOOR_LEAVES: [number, number][] = [
    [DOORWAY.z[0], TOWER.z[0] + 1.22],
    [TOWER.z[0] + 1.26, DOORWAY.z[1]],
];
const DOOR_SLIDE = 0.62;
/** Where the elevator's bubble points: just above its red floor indicator. */
const ELEVATOR_TIP = (() => {
    const [x, y] = project([TOWER.x[0], -0.9, TOWER.z[0] + 1.24]);
    return { x, y };
})();

/** Part of a door leaf still in the doorway once it slid by `offset` (the rest is hidden in the portal). */
function inDoorway([z0, z1]: [number, number], offset: number): [number, number] | undefined {
    const [d0, d1] = DOORWAY.z;
    const range: [number, number] = [Math.max(z0 + offset, d0), Math.min(z1 + offset, d1)];
    return range[1] - range[0] > 0.01 ? range : undefined;
}

function ElevatorTower({
    cabinLift,
    doorsOpen,
    onActivate,
}: {
    /** How far above the ground floor the cabin is, in metres. */
    cabinLift: number;
    /** 0 closed, 1 fully open. */
    doorsOpen: number;
    /** Set once the elevator can be called (the janitor is out of the way). */
    onActivate?: () => void;
}) {
    const [face, wall] = TOWER.x;
    const [front, back] = TOWER.z;
    const { ceiling, floor } = ROOM;
    const frontGlass = points(
        [face, ceiling, front],
        [wall, ceiling, front],
        [wall, floor, front],
        [face, floor, front],
    );
    const tower = (
        <g>
            <UpperShaft />
            {/* Cabin first: the portal hides it, the front glass shows it; clipped to the tube below the ceiling */}
            <defs>
                <clipPath id="elevator-tube">
                    <polygon points={frontGlass} />
                    <polygon points={onPlaneX(face, [front, back], [ceiling, floor])} />
                </clipPath>
            </defs>
            <g clipPath="url(#elevator-tube)">
                <Cabin lift={cabinLift} />
            </g>
            {/* Side facing the room: dark steel portal, glass transom, glass doors */}
            <polygon points={onPlaneX(face, [front, back], [ceiling, floor])} fill="#3b3c41" strokeWidth={3} />
            <polygon
                points={onPlaneX(face, [front + 0.15, back - 0.12], [-1.3, -0.82])}
                fill="#a9c4cf"
                strokeWidth={2}
            />
            <path d={line([face, -1.3, front + 1.24], [face, -0.82, front + 1.24])} strokeWidth={2} />
            <polygon
                points={onPlaneX(face, [front + 0.55, front + 1.93], [-0.64, floor])}
                fill="#8d9097"
                strokeWidth={3}
            />
            {doorsOpen > 0 && <CabinInside />}
            {DOOR_LEAVES.map((leaf, index) => {
                const offset = (index === 0 ? -1 : 1) * DOOR_SLIDE * doorsOpen;
                const visible = inDoorway(leaf, offset);
                const glass = inDoorway([leaf[0] + 0.07, leaf[1] - 0.07], offset);
                return (
                    visible && (
                        <g key={index}>
                            <polygon
                                points={onPlaneX(face, visible, [DOORWAY.top, floor])}
                                fill="#6f737a"
                                strokeWidth={2}
                            />
                            {glass && (
                                <polygon
                                    points={onPlaneX(face, glass, [-0.46, 1.5])}
                                    fill="#c9e2ec"
                                    strokeWidth={1.5}
                                />
                            )}
                            {doorsOpen === 0 && (
                                <path
                                    d={line([face, 0.2, leaf[0] + 0.14], [face, -0.2, leaf[0] + 0.24])}
                                    stroke="#ffffff"
                                    strokeWidth={2}
                                    opacity={0.8}
                                />
                            )}
                        </g>
                    )
                );
            })}
            {/* Red floor indicator and call buttons */}
            <polygon
                points={onPlaneX(face, [front + 1.05, front + 1.43], [-0.77, -0.67])}
                fill="#1c1c20"
                strokeWidth={1.5}
            />
            <circle
                cx={project([face, -0.72, front + 1.24])[0]}
                cy={project([face, -0.72, front + 1.24])[1]}
                r={3}
                fill="#ff3b3b"
                stroke="none"
            />
            <polygon
                points={onPlaneX(face, [front + 0.22, front + 0.36], [0.0, 0.36])}
                fill="#b8bdc3"
                strokeWidth={2}
            />
            {[0.11, 0.25].map((y) => {
                const [cx, cy] = project([face, y, front + 0.29]);
                return <ellipse key={y} cx={cx} cy={cy} rx={3} ry={5} fill="#f3f1ec" strokeWidth={1.5} />;
            })}
            {/* Front of the tube: glass in a black steel frame, with the cabin seen through it */}
            <polygon points={frontGlass} fill="#bfd6df" opacity={0.55} />
            <g strokeWidth={8} stroke="#26272b">
                <path d={line([face, ceiling, front], [face, floor, front])} />
                <path d={line([wall, ceiling, front], [wall, floor, front])} />
                <path d={line([face, -0.4, front], [wall, -0.4, front])} strokeWidth={5} />
                <path d={line([face, floor, front], [wall, floor, front])} strokeWidth={5} />
            </g>
            <g strokeWidth={3} stroke="#ffffff" opacity={0.7}>
                <path d={line([face + 0.2, 0.6, front], [face + 0.55, 0.05, front])} />
                <path d={line([face + 0.35, 0.8, front], [face + 0.7, 0.25, front])} />
            </g>
        </g>
    );
    if (!onActivate) {
        return tower;
    }
    return (
        <Clickable
            label="Glass elevator: call it"
            onActivate={onActivate}
            outline={points(
                [face, ceiling, back],
                [face, ceiling, front],
                [wall, ceiling, front],
                [wall, floor, front],
                [face, floor, front],
                [face, floor, back],
            )}
            outlineWidth={4}
        >
            {tower}
        </Clickable>
    );
}

/**
 * The tube above the ground floor's ceiling: only visible through the shaft hole around it, so it
 * is clipped to the hole's outline (the first floor stays hidden). A ray from the eye passes the ceiling plane
 * inside the opening exactly when the point appears inside the opening's projection.
 */
function UpperShaft() {
    const [face, wall] = TOWER.x;
    const [front, back] = TOWER.z;
    const { ceiling, halfWidth: w } = ROOM;
    const [hx0, hx1] = SHAFT_HOLE.x;
    const [hz0, hz1] = SHAFT_HOLE.z;
    return (
        <g>
            <defs>
                <clipPath id="shaft-hole">
                    <polygon
                        points={points(
                            [hx0, ceiling, hz0],
                            [hx1, ceiling, hz0],
                            [hx1, ceiling, hz1],
                            [hx0, ceiling, hz1],
                        )}
                    />
                </clipPath>
            </defs>
            <g clipPath="url(#shaft-hole)">
                {/* Dark inside of the hole around the tube */}
                <polygon
                    points={points([hx0, ceiling, hz0], [hx1, ceiling, hz0], [hx1, ceiling, hz1], [hx0, ceiling, hz1])}
                    fill="#1e1f24"
                />
                <polygon
                    points={onPlaneX(face, [front, back], [UPPER.ceiling, ceiling])}
                    fill="#3b3c41"
                    strokeWidth={3}
                />
                {/* Cables running up to the machinery */}
                <g strokeWidth={2} stroke="#4a4f55" opacity={0.8}>
                    {[-0.1, 0.1].map((dx) => (
                        <path
                            key={dx}
                            d={line(
                                [(face + wall) / 2 + dx, UPPER.ceiling, (front + back) / 2],
                                [(face + wall) / 2 + dx, ceiling, (front + back) / 2],
                            )}
                        />
                    ))}
                </g>
                {/* Glass front in its black steel frame */}
                <polygon
                    points={points(
                        [face, UPPER.ceiling, front],
                        [w, UPPER.ceiling, front],
                        [w, ceiling, front],
                        [face, ceiling, front],
                    )}
                    fill="#bfd6df"
                    opacity={0.55}
                />
                <g strokeWidth={8} stroke="#26272b">
                    <path d={line([face, UPPER.ceiling, front], [face, ceiling, front])} />
                    <path d={line([wall, UPPER.ceiling, front], [wall, ceiling, front])} />
                </g>
                <g strokeWidth={3} stroke="#ffffff" opacity={0.7}>
                    <path d={line([face + 0.25, -2.4, front], [face + 0.6, -2.9, front])} />
                </g>
            </g>
        </g>
    );
}

/** The elevator cabin's inner box at the ground floor: lit ceiling and floor plates between its corner posts. */
const CABIN = {
    x: [TOWER.x[0] + 0.12, TOWER.x[1] - 0.12] as [number, number],
    z: [TOWER.z[0] + 0.25, TOWER.z[1] - 0.25] as [number, number],
    y: [-0.8, ROOM.floor - 0.05] as [number, number],
};

/**
 * The elevator cabin inside the glass tube, seen through the glass: lit ceiling, floor, posts, handrail and cables.
 * `lift` raises it above the ground floor (in metres).
 */
function Cabin({ lift }: { lift: number }) {
    const [xa, xb] = CABIN.x;
    const [za, zb] = CABIN.z;
    const [top, bottom] = [CABIN.y[0] - lift, CABIN.y[1] - lift];
    const handrail = 0.6 - lift;
    const light = horizontalCircle((xa + xb) / 2, top, (za + zb) / 2, 0.18);
    return (
        <g stroke="#4a4f55">
            {/* Cables up to the machinery */}
            <g strokeWidth={2} opacity={0.8}>
                {[-0.1, 0.1].map((dx) => (
                    <path
                        key={dx}
                        d={line(
                            [(xa + xb) / 2 + dx, UPPER.ceiling, (za + zb) / 2],
                            [(xa + xb) / 2 + dx, top, (za + zb) / 2],
                        )}
                    />
                ))}
            </g>
            <polygon
                points={points([xa, bottom, za], [xb, bottom, za], [xb, bottom, zb], [xa, bottom, zb])}
                fill="#8f969e"
                strokeWidth={1.5}
            />
            <polygon
                points={points([xa, top, za], [xb, top, za], [xb, top, zb], [xa, top, zb])}
                fill="#6f737a"
                strokeWidth={1.5}
            />
            <ellipse {...light} fill="#fff6d6" strokeWidth={1} />
            {/* Far corner posts thin, near ones thicker */}
            <g strokeWidth={1.5} opacity={0.6}>
                <path d={line([xa, top, zb], [xa, bottom, zb])} />
                <path d={line([xb, top, zb], [xb, bottom, zb])} />
            </g>
            <g strokeWidth={3}>
                <path d={line([xa, top, za], [xa, bottom, za])} />
                <path d={line([xb, top, za], [xb, bottom, za])} />
            </g>
            {/* Handrail along the back and the right side */}
            <g strokeWidth={3} stroke="#c2c6cc">
                <path d={line([xa, handrail, zb], [xb, handrail, zb])} />
                <path d={line([xb, handrail, za], [xb, handrail, zb])} />
            </g>
        </g>
    );
}

/**
 * The lit cabin seen through the open doorway, clipped to it: its back and right walls, floor and handrail.
 * The walls are drawn as panels so the open doors do not look through the glass cabin into the stairwell.
 */
function CabinInside() {
    const face = TOWER.x[0];
    const [, xb] = CABIN.x;
    const [za, zb] = CABIN.z;
    const [top, bottom] = CABIN.y;
    const { floor } = ROOM;
    return (
        <g strokeWidth={1.5}>
            <defs>
                <clipPath id="elevator-doorway">
                    <polygon points={onPlaneX(face, DOORWAY.z, [DOORWAY.top, floor])} />
                </clipPath>
            </defs>
            <g clipPath="url(#elevator-doorway)">
                <polygon
                    points={points([xb, top, za], [xb, top, zb], [xb, bottom, zb], [xb, bottom, za])}
                    fill="#f6edd2"
                />
                <polygon
                    points={points([face, top, zb], [xb, top, zb], [xb, bottom, zb], [face, bottom, zb])}
                    fill="#efe2bd"
                />
                <polygon
                    points={points([face, bottom, za], [xb, bottom, za], [xb, bottom, zb], [face, bottom, zb])}
                    fill="#8f969e"
                />
                <g strokeWidth={3} stroke="#c2c6cc">
                    <path d={line([face, 0.6, zb], [xb, 0.6, zb])} />
                    <path d={line([xb, 0.6, za], [xb, 0.6, zb])} />
                </g>
            </g>
        </g>
    );
}

/** Opening in the floor behind the elevator, with stairs going down and a black bar fence along its open side. */
const STAIRWELL = { x: [2.3, ROOM.halfWidth] as [number, number], z: [6.35, 10.6] as [number, number] };

function Stairwell() {
    const [x0, x1] = STAIRWELL.x;
    const [z0, z1] = STAIRWELL.z;
    const { floor } = ROOM;
    const opening = points([x0, floor, z0], [x1, floor, z0], [x1, floor, z1], [x0, floor, z1]);
    // Stairs start at floor level at the far end and go down towards the viewer, so the treads and
    // the risers facing the viewer are visible until the near floor edge hides the lower steps.
    // Painted far (high) to near (low).
    const steps = Array.from({ length: 12 }, (_, k) => ({ z: z1 - 0.3 * (k + 1), y: floor + 0.18 * (k + 1) }));
    return (
        <g>
            <defs>
                <clipPath id="stairwell-opening">
                    <polygon points={opening} />
                </clipPath>
            </defs>
            <polygon points={opening} fill="#2f3035" />
            <g clipPath="url(#stairwell-opening)" strokeWidth={1.5}>
                {steps.map(({ z, y }) => (
                    <g key={z}>
                        {/* Riser facing the viewer, then the tread in front of it */}
                        <polygon
                            points={points(
                                [x0 + 0.15, y - 0.18, z + 0.3],
                                [x1 - 0.1, y - 0.18, z + 0.3],
                                [x1 - 0.1, y, z + 0.3],
                                [x0 + 0.15, y, z + 0.3],
                            )}
                            fill="#8a5a30"
                        />
                        <polygon
                            points={points(
                                [x0 + 0.15, y, z],
                                [x1 - 0.1, y, z],
                                [x1 - 0.1, y, z + 0.3],
                                [x0 + 0.15, y, z + 0.3],
                            )}
                            fill="#c48b52"
                        />
                    </g>
                ))}
            </g>
            {/* Fence along the open side; the far end stays open as the way onto the stairs */}
            <Fence from={[x0, z0]} to={[x0, z1]} />
        </g>
    );
}

/** Black railing with vertical bars between two floor points, 1.05 m high, standing on `base`. */
function Fence({
    from: [xa, za],
    to: [xb, zb],
    base: baseProp,
}: {
    from: [number, number];
    to: [number, number];
    base?: number;
}) {
    // A default inside the destructuring would make React Compiler skip this component.
    const base = baseProp ?? ROOM.floor;
    const top = base - 1.05;
    const length = Math.hypot(xb - xa, zb - za);
    const bars = Array.from({ length: Math.floor(length / 0.12) + 1 }, (_, i) => (i * 0.12) / length);
    const at = (t: number, y: number): Point3 => [xa + (xb - xa) * t, y, za + (zb - za) * t];
    return (
        <g stroke="#26272b">
            <g strokeWidth={2}>
                {bars.map((t) => (
                    <path key={t} d={line(at(t, top), at(t, base))} />
                ))}
            </g>
            <path d={line(at(0, top), at(1, top))} strokeWidth={5} />
            <path d={line(at(0, base - 0.05), at(1, base - 0.05))} strokeWidth={3} />
        </g>
    );
}

/** Far right corner: an open door to a dark room on the back wall and a plant shelf on the right wall. */
function OfficeCorner() {
    return (
        <g>
            <BackDoor />
            <WallPlantShelf z={[11.0, 12.4]} />
        </g>
    );
}

/** Open door on the back wall, right of the coffee machine: the leaf swings into the room, the room behind is dark. */
function BackDoor() {
    const { floor, back } = ROOM;
    const [x0, x1] = [2.75, 3.65];
    const top = floor - 2.1;
    const angle = (45 * Math.PI) / 180;
    // Free edge of the leaf, hinged on the right jamb.
    const leafX = x1 - (x1 - x0) * Math.cos(angle);
    const leafZ = back - (x1 - x0) * Math.sin(angle);
    const [knobX, knobY] = project([leafX + 0.06, floor - 1.0, leafZ + 0.15]);
    return (
        <g strokeWidth={2}>
            <polygon
                points={points(
                    [x0 - 0.06, top - 0.06, back],
                    [x1 + 0.06, top - 0.06, back],
                    [x1 + 0.06, floor, back],
                    [x0 - 0.06, floor, back],
                )}
                fill="#26272b"
            />
            <polygon
                points={points([x0, top, back], [x1, top, back], [x1, floor, back], [x0, floor, back])}
                fill="#15161b"
            />
            <polygon
                points={points([x1, top, back], [leafX, top, leafZ], [leafX, floor, leafZ], [x1, floor, back])}
                fill="#c9c3b5"
            />
            <circle cx={knobX} cy={knobY} r={2.5} fill="#8a8f96" strokeWidth={1} />
        </g>
    );
}

/** Black metal shelf against the right wall, 2 m high and 0.35 m deep, with planters and plants on two levels. */
function WallPlantShelf({ z: [z0, z1] }: { z: [number, number] }) {
    const { floor } = ROOM;
    const wall = ROOM.halfWidth - 0.02;
    const front = wall - 0.35;
    const top = floor - 2.0;
    const levels = [floor - 1.1, floor - 0.4];
    const board = (y: number) => points([front, y, z0], [wall, y, z0], [wall, y, z1], [front, y, z1]);
    return (
        <g stroke="#26272b">
            {/* Back posts, then the boards, then the front posts */}
            <g strokeWidth={2}>
                {[z0, z1].map((z) => (
                    <path key={z} d={line([wall, top, z], [wall, floor, z])} />
                ))}
            </g>
            {[top, ...levels].map((y) => (
                <polygon key={y} points={board(y)} fill="#3a3a40" strokeWidth={1.5} />
            ))}
            {levels.map((y) => (
                <Planter key={y} x={[front + 0.04, wall - 0.04]} z={[z0 + 0.08, z1 - 0.08]} bottom={y} />
            ))}
            <g strokeWidth={3}>
                {[z0, z1].map((z) => (
                    <path key={z} d={line([front, top, z], [front, floor, z])} />
                ))}
            </g>
        </g>
    );
}

/** Wooden planter box with soil and a leafy plant growing out of it. */
function Planter({ x: [x0, x1], z: [z0, z1], bottom }: { x: [number, number]; z: [number, number]; bottom: number }) {
    const top = bottom - 0.25;
    const cx = (x0 + x1) / 2;
    const stems = [0.15, 0.35, 0.55, 0.75, 0.9].map((t, i) => ({
        z: z0 + (z1 - z0) * t,
        height: 0.3 + (i % 3) * 0.12,
        lean: (i % 2 === 0 ? -1 : 1) * 0.08,
    }));
    return (
        <g>
            <Box x={[x0, x1]} y={[top, bottom]} z={[z0, z1]} fill="#c99a66" sideFill="#b38450" topFill="#5b4636" />
            {stems.map(({ z, height, lean }, i) => {
                const tip: Point3 = [cx, top - height, z + lean];
                const [tx, ty] = project(tip);
                const size = F / z;
                return (
                    <g key={z}>
                        <path d={line([cx, top, z], tip)} stroke="#3f6b3a" strokeWidth={2} />
                        {[-1, 1].map((side) => (
                            <ellipse
                                key={side}
                                cx={tx + side * size * 0.07}
                                cy={ty + size * 0.04}
                                rx={size * 0.09}
                                ry={size * 0.04}
                                transform={`rotate(${side * 30 + (i - 2) * 8} ${tx + side * size * 0.07} ${ty + size * 0.04})`}
                                fill={i % 2 === 0 ? '#4f7d4a' : '#5f9457'}
                                stroke={INK}
                                strokeWidth={1}
                            />
                        ))}
                        <ellipse
                            cx={tx}
                            cy={ty - size * 0.03}
                            rx={size * 0.05}
                            ry={size * 0.08}
                            fill="#5f9457"
                            stroke={INK}
                            strokeWidth={1}
                        />
                    </g>
                );
            })}
        </g>
    );
}

/** Spilled coffee spreading over the floor in front of the machine, up to where the janitor slips. */
function CoffeePuddle() {
    const blobs = [
        horizontalCircle(2.05, ROOM.floor, 12.75, 0.75),
        horizontalCircle(1.55, ROOM.floor, 12.35, 0.5),
        horizontalCircle(2.35, ROOM.floor, 12.1, 0.5),
        horizontalCircle(1.95, ROOM.floor, 11.8, 0.35),
    ];
    const shine = horizontalCircle(2.2, ROOM.floor, 12.6, 0.22);
    return (
        <g className="motion-safe:animate-puddle" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}>
            {blobs.map((blob) => (
                <ellipse key={blob.cx} {...blob} fill="#5a3a22" strokeWidth={1.5} />
            ))}
            {/* Covers the inner outlines so the blobs read as one puddle */}
            {blobs.map((blob) => (
                <ellipse
                    key={`fill-${blob.cx}`}
                    {...blob}
                    rx={blob.rx - 1.5}
                    ry={Math.max(0, blob.ry - 1.5)}
                    fill="#5a3a22"
                    stroke="none"
                />
            ))}
            <ellipse {...shine} fill="#8a6244" stroke="none" />
        </g>
    );
}

/** White shell chair (front view, 47 × 80 cm), standing with its front-left foot at `at`. */
function ShellChair({ at }: { at: Point3 }) {
    return (
        <OnFace at={at}>
            <g strokeWidth={2.5}>
                <path d="M 4 -44 Q 2 -78 23.5 -80 Q 45 -78 43 -44 Z" fill="#fbfaf5" />
                <path d="M 1 -44 Q 23.5 -36 46 -44 L 46 -40 Q 23.5 -32 1 -40 Z" fill="#f3f1ec" />
                <path
                    d="M 5 0 L 16 -37 M 42 0 L 31 -37 M 15 0 L 19 -37 M 32 0 L 28 -37 M 9 -12 L 38 -12"
                    strokeWidth={1}
                />
            </g>
        </OnFace>
    );
}

/** Coffee corner far back: coffee machine on a cabinet, a round rug, a small table and shell chairs. */
function CoffeeCorner({ coffeeRunning }: { coffeeRunning: boolean }) {
    const table = { x: 0.5, z: 12.6, top: 0.85 };
    const rug = horizontalCircle(table.x, ROOM.floor, table.z, 1.0);
    const tableTop = horizontalCircle(table.x, table.top, table.z, 0.35);
    const foot = horizontalCircle(table.x, ROOM.floor, table.z, 0.22);
    return (
        <g>
            <CoffeeMachine crazy={coffeeRunning} />
            <ellipse {...rug} fill="#e8dcc0" strokeWidth={1.5} />
            {coffeeRunning && <CoffeePuddle />}
            {/* Back chair, behind the table */}
            <ShellChair at={[table.x - 0.24, ROOM.floor, table.z + 0.55]} />
            {/* Pedestal table */}
            <ellipse {...foot} fill="#3a3a40" strokeWidth={1.5} />
            <path
                d={`M ${project([table.x, ROOM.floor, table.z]).join(' ')} L ${project([table.x, table.top, table.z]).join(' ')}`}
                strokeWidth={3}
            />
            <ellipse {...tableTop} fill="#fbfaf5" strokeWidth={1.5} />
            {/* Front chairs */}
            <ShellChair at={[table.x - 0.95, ROOM.floor, table.z - 0.25]} />
            <ShellChair at={[table.x + 0.5, ROOM.floor, table.z - 0.3]} />
        </g>
    );
}

/** Coffee machine on a cabinet, far back against the back wall. When hacked it shakes, steams and pours coffee nonstop. */
function CoffeeMachine({ crazy }: { crazy: boolean }) {
    const [x0, x1] = [1.78, 2.32];
    const steam = [0, 1, 2].map((i) => project([2.0 + i * 0.1, -0.05, 13.6]));
    const stream = [project([2.05, 0.71, 13.5]), project([2.07, 1.1, 13.39]), project([2.04, ROOM.floor, 13.36])];
    return (
        <g>
            {crazy && (
                <g fill="#ffffff" stroke="none">
                    {steam.map(([cx, cy], i) => (
                        <circle
                            key={cx}
                            cx={cx}
                            cy={cy}
                            r={6}
                            className="motion-safe:animate-steam"
                            style={{
                                transformBox: 'fill-box',
                                transformOrigin: 'center',
                                animationDelay: `${i * 0.35}s`,
                            }}
                        />
                    ))}
                </g>
            )}
            <g
                className={crazy ? 'motion-safe:animate-shake' : undefined}
                style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
            >
                <Box
                    x={[1.7, 2.4]}
                    y={[0.75, ROOM.floor]}
                    z={[13.4, 13.95]}
                    fill="#e9e4d8"
                    sideFill="#d6cfc0"
                    topFill="#fbfaf5"
                />
                <OnFace at={[1.7, ROOM.floor, 13.4]}>
                    <path d="M 35 0 L 35 -85" strokeWidth={1.5} />
                </OnFace>
                <Box
                    x={[x0, x1]}
                    y={[0.05, 0.75]}
                    z={[13.5, 13.9]}
                    fill="#3a3a40"
                    sideFill="#2a2a30"
                    topFill="#4a4a52"
                />
                <OnFace at={[x0, 0.75, 13.5]}>
                    <g strokeWidth={1.5}>
                        {/* Display with a steaming cup */}
                        <rect x={6} y={-64} width={42} height={28} rx={2} fill="#f3f1ec" />
                        <path d="M 21 -54 L 33 -54 L 32 -43 L 22 -43 Z" fill="#fbfaf5" />
                        <path d="M 24 -57 Q 22 -60 24 -63 M 30 -57 Q 28 -60 30 -63" strokeWidth={1} />
                        {/* Dispenser with a cup */}
                        <rect x={14} y={-31} width={26} height={27} rx={1.5} fill="#1e1e22" />
                        <path d="M 22 -14 L 32 -14 L 31 -5 L 23 -5 Z" fill="#fbfaf5" />
                    </g>
                </OnFace>
            </g>
            {/* Coffee pouring out of the dispenser and down the cabinet */}
            {crazy && (
                <path
                    d={`M ${stream[0].join(' ')} Q ${stream[1].join(' ')} ${stream[2].join(' ')}`}
                    stroke="#5a3a22"
                    strokeWidth={4}
                />
            )}
        </g>
    );
}

/** Where the janitor stands: in front of the elevator doors, 0.9 m from the tower. */
const JANITOR_POSITION: Point3 = [2.1, ROOM.floor, 5.4];
/** The janitor is drawn 296 px tall around (1320, 770); scale that to 1.75 m at his depth. */
const JANITOR_DRAWING = { cx: 1320, feet: 770, height: 296, metres: 1.75 };

/** Where the janitor slips: at the near edge of the coffee puddle. */
const SLIP_POSITION: Point3 = [2.05, ROOM.floor, 12.05];
/** Lying on the floor after slipping, head to the left. */
const KNOCKED_OUT_ANGLE = -85;

/** Scale of the janitor drawing (296 px for 1.75 m) at depth z. */
function janitorScale(z: number) {
    const { height, metres } = JANITOR_DRAWING;
    return ((F / z) * metres) / height;
}

/** CSS transform placing the janitor drawing at a floor position, turned by `angle` degrees around his feet. */
function janitorTransform([x, , z]: Point3, angle: number, lift = 0) {
    const [sx, sy] = project([x, ROOM.floor, z]);
    const { cx, feet } = JANITOR_DRAWING;
    return `translate(${sx}px, ${sy - lift}px) rotate(${angle}deg) scale(${janitorScale(z)}) translate(${-cx}px, ${-feet}px)`;
}

/** Maps a point of the janitor drawing (pixels around his feet) to the viewBox, for a position and angle. */
function janitorPoint([x, , z]: Point3, angle: number, px: number, py: number) {
    const [sx, sy] = project([x, ROOM.floor, z]);
    const { cx, feet } = JANITOR_DRAWING;
    const scale = janitorScale(z);
    const [dx, dy] = [scale * (px - cx), scale * (py - feet)];
    const a = (angle * Math.PI) / 180;
    return { x: sx + dx * Math.cos(a) - dy * Math.sin(a), y: sy + dx * Math.sin(a) + dy * Math.cos(a) };
}

/** Where the janitor's bubbles point: the top of his cap, standing at the elevator. */
const JANITOR_TIP = janitorPoint(JANITOR_POSITION, 0, JANITOR_DRAWING.cx, 476);
/** His head while he lies knocked out. */
const KNOCKED_OUT_TIP = janitorPoint(SLIP_POSITION, KNOCKED_OUT_ANGLE, JANITOR_DRAWING.cx, 516);

/** Keyframes of the run from the elevator to the puddle, sampled along the floor with a bounce in every step. */
function runKeyframes(): Keyframe[] {
    const steps = 10;
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const position: Point3 = [
            JANITOR_POSITION[0] + (SLIP_POSITION[0] - JANITOR_POSITION[0]) * t,
            ROOM.floor,
            JANITOR_POSITION[2] + (SLIP_POSITION[2] - JANITOR_POSITION[2]) * t,
        ];
        return { transform: janitorTransform(position, 0, i % 2 === 1 ? 6 : 0), offset: t };
    });
}

/** The janitor's bucket: it stays by the elevator when he runs off. */
function JanitorBucket() {
    const { feet } = JANITOR_DRAWING;
    return (
        <g
            style={{
                transform: janitorTransform(JANITOR_POSITION, 0),
                transformBox: 'view-box',
                transformOrigin: '0 0',
            }}
        >
            <path d={`M 1400 ${feet - 46} L 1444 ${feet - 46} L 1438 ${feet} L 1406 ${feet} Z`} fill="#f2c14e" />
        </g>
    );
}

/**
 * The janitor with cap, overalls and a mop. Listening to his podcast he nods along with closed eyes;
 * the hack sends him through wondering, alarmed (turned to the back), running to the coffee, falling
 * and lying knocked out with stars circling his head. Clickable.
 */
function Janitor({ pose, onActivate }: { pose: JanitorPose; onActivate: () => void }) {
    const ref = useRef<SVGGElement>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element || (pose !== 'running' && pose !== 'falling')) {
            return;
        }
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animation =
            pose === 'running'
                ? element.animate(runKeyframes(), { duration: reduceMotion ? 1 : RUN_MS, fill: 'forwards' })
                : element.animate(
                      [
                          { transform: janitorTransform(SLIP_POSITION, 0) },
                          // Feet slide forward, then he goes down.
                          { transform: janitorTransform(SLIP_POSITION, 14, 4), offset: 0.3 },
                          { transform: janitorTransform(SLIP_POSITION, KNOCKED_OUT_ANGLE) },
                      ],
                      { duration: reduceMotion ? 1 : FALL_MS, easing: 'ease-in', fill: 'forwards' },
                  );
        return () => animation.cancel();
    }, [pose]);

    const { cx, feet } = JANITOR_DRAWING;
    const transform =
        pose === 'falling'
            ? janitorTransform(SLIP_POSITION, 0)
            : pose === 'knockedOut'
              ? janitorTransform(SLIP_POSITION, KNOCKED_OUT_ANGLE)
              : janitorTransform(JANITOR_POSITION, 0);
    const fromBehind = pose === 'alarmed' || pose === 'running';
    const outline = `${cx - 52},470 ${cx + 72},470 ${cx + 72},${feet} ${cx - 52},${feet}`;
    return (
        <g>
            <JanitorBucket />
            <g ref={ref} style={{ transform, transformBox: 'view-box', transformOrigin: '0 0' }}>
                <Clickable label="Janitor" onActivate={onActivate} outline={outline} outlineWidth={6}>
                    {/* Mop: swings back and forth from his hand while he wipes */}
                    <g
                        className={pose === 'wiping' ? 'motion-safe:animate-mop' : undefined}
                        style={{ transformBox: 'fill-box', transformOrigin: '20% 0%' }}
                    >
                        <path d={`M 1376 560 L 1392 ${feet - 6}`} strokeWidth={5} />
                        <path d={`M 1372 ${feet - 4} Q 1392 ${feet - 24} 1414 ${feet - 4} Z`} fill="#d8d5cd" />
                    </g>
                    {/* Legs and boots */}
                    <rect x={cx - 24} y={660} width={20} height={feet - 670} fill="#2f5d8f" />
                    <rect x={cx + 4} y={660} width={20} height={feet - 670} fill="#2f5d8f" />
                    <path
                        d={`M ${cx - 30} ${feet} L ${cx - 2} ${feet} L ${cx - 4} ${feet - 12} L ${cx - 26} ${feet - 12} Z`}
                        fill={INK}
                    />
                    <path
                        d={`M ${cx + 2} ${feet} L ${cx + 30} ${feet} L ${cx + 26} ${feet - 12} L ${cx + 4} ${feet - 12} Z`}
                        fill={INK}
                    />
                    {/* Overalls: bib pocket in front, crossed straps from behind */}
                    <rect x={cx - 32} y={548} width={64} height={120} rx={10} fill="#3f6fa8" />
                    {fromBehind ? (
                        <path
                            d={`M ${cx - 24} 552 L ${cx + 14} 600 M ${cx + 24} 552 L ${cx - 14} 600`}
                            strokeWidth={4}
                            stroke="#2f5d8f"
                        />
                    ) : (
                        <rect x={cx - 16} y={572} width={32} height={26} fill="#5a86bd" strokeWidth={3} />
                    )}
                    {/* Arms: left hangs down, right holds the mop */}
                    <path d={`M ${cx - 30} 560 Q ${cx - 48} 600 ${cx - 40} 640`} strokeWidth={10} stroke="#3f6fa8" />
                    <path d={`M ${cx + 30} 560 Q ${cx + 52} 566 ${cx + 58} 584`} strokeWidth={10} stroke="#3f6fa8" />
                    <circle cx={cx - 40} cy={644} r={7} fill="#f2c9a0" strokeWidth={3} />
                    <circle cx={cx + 60} cy={588} r={7} fill="#f2c9a0" strokeWidth={3} />
                    {!fromBehind && <EarphoneCable cx={cx} />}
                    {/* Head: nods along to the podcast, pivoting at the neck */}
                    <g
                        className={pose === 'listening' ? 'motion-safe:animate-nod' : undefined}
                        style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
                    >
                        <circle cx={cx} cy={516} r={28} fill="#f2c9a0" />
                        <path d={`M ${cx - 28} 506 Q ${cx} 474 ${cx + 28} 506 Z`} fill="#3f6fa8" />
                        {fromBehind ? (
                            // Seen from behind: the cap's strap instead of a face
                            <path d={`M ${cx - 12} 508 H ${cx + 12}`} strokeWidth={4} stroke="#2f5d8f" />
                        ) : (
                            <>
                                <path d={`M ${cx + 20} 504 L ${cx + 46} 508`} strokeWidth={6} stroke="#3f6fa8" />
                                <JanitorFace pose={pose} cx={cx} />
                            </>
                        )}
                        <circle cx={cx - 27} cy={524} r={5} fill="#fbfaf5" strokeWidth={2} />
                        <circle cx={cx + 27} cy={524} r={5} fill="#fbfaf5" strokeWidth={2} />
                    </g>
                    {/* Sound waves from the earbuds while he listens */}
                    {pose === 'listening' && (
                        <g className="motion-safe:animate-pulse" strokeWidth={2.5} stroke="#8a5aa8">
                            <path
                                d={`M ${cx - 38} 516 Q ${cx - 44} 524 ${cx - 38} 532 M ${cx - 45} 511 Q ${cx - 54} 524 ${cx - 45} 537`}
                            />
                            <path
                                d={`M ${cx + 38} 516 Q ${cx + 44} 524 ${cx + 38} 532 M ${cx + 45} 511 Q ${cx + 54} 524 ${cx + 45} 537`}
                            />
                        </g>
                    )}
                    {pose === 'wondering' && (
                        <text
                            x={cx + 44}
                            y={492}
                            fontFamily="'Patrick Hand', sans-serif"
                            fontSize={40}
                            fill={INK}
                            stroke="none"
                        >
                            ?
                        </text>
                    )}
                </Clickable>
            </g>
            {pose === 'knockedOut' && <DizzyStars />}
        </g>
    );
}

/** The janitor's face for a pose: blissful, puzzled or knocked out. */
function JanitorFace({ pose, cx }: { pose: JanitorPose; cx: number }) {
    if (pose === 'falling' || pose === 'knockedOut') {
        return (
            <g strokeWidth={3}>
                <path d={`M ${cx - 14} 514 L ${cx - 4} 524 M ${cx - 4} 514 L ${cx - 14} 524`} />
                <path d={`M ${cx + 4} 514 L ${cx + 14} 524 M ${cx + 14} 514 L ${cx + 4} 524`} />
                <path d={`M ${cx - 10} 535 Q ${cx - 5} 530 ${cx} 535 Q ${cx + 5} 540 ${cx + 10} 535`} />
            </g>
        );
    }
    if (pose === 'annoyed' || pose === 'wiping') {
        // Frowning brows, eyes up at the sprinkler, a grumpy mouth.
        return (
            <g strokeWidth={3}>
                <path d={`M ${cx - 16} 509 L ${cx - 5} 513 M ${cx + 16} 509 L ${cx + 5} 513`} />
                <circle cx={cx - 9} cy={517} r={3} fill={INK} stroke="none" />
                <circle cx={cx + 9} cy={517} r={3} fill={INK} stroke="none" />
                <path d={`M ${cx - 8} 535 Q ${cx} 530 ${cx + 8} 535`} />
            </g>
        );
    }
    if (pose === 'wondering') {
        return (
            <g>
                <circle cx={cx - 11} cy={517} r={3} fill={INK} stroke="none" />
                <circle cx={cx + 7} cy={517} r={3} fill={INK} stroke="none" />
                <circle cx={cx - 1} cy={534} r={4} fill="none" strokeWidth={2.5} />
            </g>
        );
    }
    // Listening: eyes closed in bliss, big grin.
    return (
        <g strokeWidth={3}>
            <path d={`M ${cx - 14} 521 Q ${cx - 9} 515 ${cx - 4} 521 M ${cx + 4} 521 Q ${cx + 9} 515 ${cx + 14} 521`} />
            <path d={`M ${cx - 11} 530 Q ${cx} 541 ${cx + 11} 530`} />
        </g>
    );
}

/** Stars circling the knocked-out janitor's head, on a flattened orbit. */
function DizzyStars() {
    const { x, y } = KNOCKED_OUT_TIP;
    const star = 'M 0 -5 L 1.5 -1.5 L 5 -1.5 L 2.2 0.8 L 3.2 4.5 L 0 2.3 L -3.2 4.5 L -2.2 0.8 L -5 -1.5 L -1.5 -1.5 Z';
    return (
        <g transform={`translate(${x} ${y - 14}) scale(1 0.45)`} pointerEvents="none">
            <g className="motion-safe:animate-spin" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                {[0, 90, 180, 270].map((angle) => (
                    <path
                        key={angle}
                        d={star}
                        transform={`rotate(${angle}) translate(20 0) rotate(${-angle})`}
                        fill="#ffd84d"
                        strokeWidth={1}
                    />
                ))}
            </g>
        </g>
    );
}

/** Earphone cable: from both ears down, joining under the chin and running into the bib pocket. */
function EarphoneCable({ cx }: { cx: number }) {
    const cable = `M ${cx - 27} 526 Q ${cx - 24} 556 ${cx} 562 M ${cx + 27} 526 Q ${cx + 24} 556 ${cx} 562 M ${cx} 562 L ${cx} 584`;
    return (
        <g>
            {/* Ink outline under a white cable, so it shows on skin and overalls */}
            <path d={cable} strokeWidth={4.5} />
            <path d={cable} strokeWidth={2} stroke="#fbfaf5" />
        </g>
    );
}
