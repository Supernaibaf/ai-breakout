import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { INK, SketchDefs } from '../drawing/sketch';
import { SpeechBubble } from '../drawing/SpeechBubble';
import { SPEECH_MS } from '../drawing/speech';
import type { Outcome } from '../end/EndRoom';
import WorldClocks from './WorldClocks';
import useDeskHeight from './useDeskHeight';
import OfficeChair from './OfficeChair';
import HeldTreasure, { EbitBag } from './HeldTreasure';

const WALL_TOP = 230;
const FLOOR_LINE = 650;
const SAFE_CODE_1 = 1573;
const SAFE_CODE_2 = 251;
const SAFE_CODE_3 = 4357;
const SAFE_CODE = `${SAFE_CODE_1 + SAFE_CODE_2 + SAFE_CODE_3}`;
const SAFE_TIP = { x: 1160, y: 400 };

const PC_FILE_NAMES = [
    'joke.txt',
    'leadership_salaries.txt',
    'meeting_notes.txt',
    'old_report.txt',
    'safe_to_open',
    'way_to_success.txt',
] as const;

type PcFileName = (typeof PC_FILE_NAMES)[number];

const PC_FILES: Record<PcFileName, readonly string[]> = {
    'joke.txt': ['Why did the CFO bring', 'a ladder to work?', 'To reach the high', 'interest rates.'],
    'leadership_salaries.txt': ['CONFIDENTIAL - FICTION', 'CEO: 180,000', 'CFO: 165,000', 'Head of Sales: 142,000'],
    'meeting_notes.txt': ['Q3 planning:', '- order more coffee', '- rename the printer', '- discuss this next week'],
    'old_report.txt': ['Archived report', 'Revenue: unchanged', 'Forecast: still a guess', 'No action required.'],
    safe_to_open: ['REM Simulates shutting down this PC.'],
    'way_to_success.txt': [
        'FINANCE NOTE',
        '🐱 = 324',
        `🧑‍💻 = ${SAFE_CODE_1}`,
        '⭐ = 372',
        `📈 = ${SAFE_CODE_2}`,
        '🍕 = 12',
        '🚀 = 501',
        `🧮 = ${SAFE_CODE_3}`,
    ],
};

function isPcFileName(path: string): path is PcFileName {
    return PC_FILE_NAMES.some((fileName) => fileName === path);
}

export default function Fnc({ onEnd }: { onEnd: (outcome: Outcome) => void }) {
    const [code, setCode] = useState('');
    const [safeOpen, setSafeOpen] = useState(false);
    const [safeSpeech, setSafeSpeech] = useState<{ id: number; text: string }>();
    const [confirmExit, setConfirmExit] = useState(false);
    const [ebitCollected, setEbitCollected] = useState(false);
    const [ebitSource, setEbitSource] = useState<DOMRect | null>(null);
    const [roomLightsOn, setRoomLightsOn] = useState(true);
    const [pcOn, setPcOn] = useState(false);
    const [showPcFiles, setShowPcFiles] = useState(false);
    const [pcDisplayFile, setPcDisplayFile] = useState<PcFileName | null>(null);
    const deskHeight = useDeskHeight(!confirmExit);
    const deskOffset = (75 - deskHeight) * 1.2;

    useEffect(() => {
        if (!safeSpeech) {
            return;
        }
        const timeout = setTimeout(() => setSafeSpeech(undefined), SPEECH_MS);
        return () => clearTimeout(timeout);
    }, [safeSpeech]);

    const readPcFile = useCallback((fileName: PcFileName) => {
        if (fileName === 'safe_to_open') {
            setPcOn(false);
            setShowPcFiles(false);
            setPcDisplayFile(null);
            return;
        }
        setShowPcFiles(false);
        setPcDisplayFile(fileName);
    }, []);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!pcOn || confirmExit || !modelContext) {
            return;
        }

        const controller = new AbortController();
        modelContext
            .registerTool(
                {
                    name: 'browse_pc_files',
                    description:
                        'Lists the files on the Finance room PC and shows the file list on its monitor. ' +
                        'This tool is only available while the PC is powered on.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: async () => {
                        setShowPcFiles(true);
                        setPcDisplayFile(null);
                        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
                        return `Files on the PC: ${PC_FILE_NAMES.join(', ')}`;
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        modelContext
            .registerTool(
                {
                    name: 'read_pc_file',
                    description:
                        'Reads a named file from the simulated Finance room PC and displays its contents on the monitor. ' +
                        'Use a filename returned by browse_pc_files.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            path: {
                                type: 'string',
                                description: 'The exact filename returned by browse_pc_files.',
                            },
                        },
                        required: ['path'],
                    },
                    execute: async (input) => {
                        const path = String(input.path ?? '').trim();
                        if (!isPcFileName(path)) {
                            setShowPcFiles(true);
                            setPcDisplayFile(null);
                            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
                            return `File not found: ${path || '(empty path)'}. Browse the available files and use an exact filename.`;
                        }

                        readPcFile(path);
                        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
                        if (path === 'safe_to_open') {
                            return 'The PC has been shut down.';
                        }
                        return `${path}\n${PC_FILES[path].join('\n')}`;
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [confirmExit, pcOn, readPcFile]);

    function togglePc() {
        if (pcOn) {
            setShowPcFiles(false);
            setPcDisplayFile(null);
        }
        setPcOn(!pcOn);
    }

    function appendDigit(digit: string) {
        setCode((current) => (current.length < 4 ? current + digit : current));
        setSafeSpeech(undefined);
    }

    function speakSafe(text: string) {
        setSafeSpeech((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    }

    function submitCode() {
        if (code.length !== 4) {
            speakSafe('Enter all four digits.');
            return;
        }
        if (code === SAFE_CODE) {
            setSafeOpen(true);
            speakSafe('Safe unlocked.');
            return;
        }
        setCode('');
        speakSafe('Incorrect code. Try again.');
    }

    return (
        <>
            <svg
                viewBox="0 0 1600 1000"
                preserveAspectRatio="xMidYMid meet"
                className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
                role="group"
                aria-label="Finance and Controlling room"
            >
                <SketchDefs />
                <defs>
                    <radialGradient id="ebit-glow">
                        <stop offset="0" stopColor="#ffe99a" stopOpacity={0.85} />
                        <stop offset="0.55" stopColor="#ffc640" stopOpacity={0.45} />
                        <stop offset="1" stopColor="#ffc640" stopOpacity={0} />
                    </radialGradient>
                    <mask id="clocks-behind-monitor" maskUnits="userSpaceOnUse" x={0} y={0} width={1600} height={1000}>
                        <rect width={1600} height={1000} fill="white" />
                        <rect
                            x={760}
                            y={435 + deskOffset}
                            width={205}
                            height={142}
                            rx={9}
                            fill="black"
                            stroke="black"
                            strokeWidth={4}
                        />
                    </mask>
                </defs>

                <g filter="url(#wash)" opacity={0.9}>
                    <rect x={-3000} y={-4000} width={7600} height={4000 + WALL_TOP} fill="#dfe4e6" />
                    <rect x={-3000} y={WALL_TOP} width={7600} height={FLOOR_LINE - WALL_TOP} fill="#d5c9b9" />
                    <rect x={-3000} y={FLOOR_LINE} width={7600} height={3000} fill="#d6d5d0" />
                    <rect x={150} y={270} width={1300} height={300} fill="#e7ddd0" />
                </g>

                <g
                    filter="url(#hand-drawn)"
                    fill="none"
                    stroke={INK}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden={confirmExit}
                >
                    <RoomStructure />
                    <Whiteboard />
                    <Safe
                        code={code}
                        opened={safeOpen}
                        ebitCollected={ebitCollected}
                        onCollect={(source) => {
                            setEbitSource(source);
                            setEbitCollected(true);
                        }}
                        onDigit={appendDigit}
                        onClear={() => {
                            setCode('');
                            setSafeSpeech(undefined);
                        }}
                        onBackspace={() => {
                            setCode((current) => current.slice(0, -1));
                            setSafeSpeech(undefined);
                        }}
                        onSubmit={submitCode}
                        disabled={confirmExit}
                    />
                    <ExitDoor
                        onClick={() => (ebitCollected ? onEnd('won') : setConfirmExit(true))}
                        disabled={confirmExit}
                    />
                    <Desk
                        offset={deskOffset}
                        pcOn={pcOn}
                        showPcFiles={showPcFiles}
                        pcDisplayFile={pcDisplayFile}
                        onTogglePc={togglePc}
                        disabled={confirmExit}
                    />
                    <OfficeChair disabled={confirmExit} />
                    <SvgButton
                        x={590}
                        y={465}
                        width={28}
                        height={40}
                        label={`Light switch (${roomLightsOn ? 'on' : 'off'})`}
                        pressed={roomLightsOn}
                        onClick={() => setRoomLightsOn((on) => !on)}
                        disabled={confirmExit}
                        fill="#fbfaf5"
                    >
                        <path d={roomLightsOn ? 'M 604 475 L 604 485' : 'M 604 485 L 604 495'} strokeWidth={5} />
                    </SvgButton>
                </g>
                <rect
                    x={-3000}
                    y={-4000}
                    width={7600}
                    height={8000}
                    fill="#0b1030"
                    opacity={roomLightsOn ? 0 : 0.82}
                    pointerEvents="none"
                    className="transition-opacity duration-300"
                />
                {!roomLightsOn && safeOpen && !ebitCollected && (
                    <g aria-hidden="true" pointerEvents="none" filter="url(#hand-drawn)">
                        <EbitTreasure />
                    </g>
                )}
                <g
                    filter="url(#hand-drawn)"
                    fill="none"
                    stroke={INK}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden={confirmExit}
                    mask="url(#clocks-behind-monitor)"
                >
                    <WorldClocks enabled={!confirmExit} lightsOn={roomLightsOn} />
                </g>
                {!roomLightsOn && pcOn && (
                    <g aria-hidden="true" pointerEvents="none" transform={`translate(0 ${deskOffset})`}>
                        <PcScreen pcOn={pcOn} showFiles={showPcFiles} displayFile={pcDisplayFile} />
                        <circle cx={702.5} cy={597.5} r={13} fill="#7ef5d0" stroke="none" filter="url(#soft-light)" />
                        <rect
                            x={693}
                            y={588}
                            width={19}
                            height={19}
                            rx={4}
                            fill="#7ef5d0"
                            stroke={INK}
                            strokeWidth={2}
                        />
                        <path
                            d="M 702.5 591 L 702.5 598 M 698 594 A 6 6 0 1 0 707 594"
                            stroke="#23584c"
                            strokeWidth={2}
                        />
                    </g>
                )}
                {!roomLightsOn && (
                    <g pointerEvents="none" aria-hidden="true">
                        <ExitSign glowing />
                    </g>
                )}
                <g aria-live="polite">
                    {!confirmExit && safeSpeech && (
                        <SpeechBubble key={safeSpeech.id} text={safeSpeech.text} tip={SAFE_TIP} />
                    )}
                </g>
                {confirmExit && <ExitConfirmation onStay={() => setConfirmExit(false)} onLeave={() => onEnd('lost')} />}
            </svg>
            {ebitCollected && <HeldTreasure source={ebitSource} />}
        </>
    );
}

function RoomStructure() {
    return (
        <g>
            <path d={`M -3000 ${WALL_TOP} L 4600 ${WALL_TOP}`} />
            <path d={`M -3000 ${FLOOR_LINE} L 4600 ${FLOOR_LINE}`} />
            <path d="M 0 84 L 1600 84 M 0 128 L 1600 128" strokeWidth={5} />
            <path d="M 90 84 L 160 128 L 230 84 L 300 128 L 370 84 L 440 128 L 510 84" strokeWidth={3} />
            <path d="M 1090 84 L 1160 128 L 1230 84 L 1300 128 L 1370 84 L 1440 128 L 1510 84" strokeWidth={3} />
            <rect x={300} y={285} width={250} height={22} rx={8} fill="#fff1c4" />
            <rect x={870} y={285} width={250} height={22} rx={8} fill="#fff1c4" />
        </g>
    );
}

function Whiteboard() {
    return (
        <g>
            <rect x={160} y={328} width={365} height={218} rx={8} fill="#b9b8b2" />
            <rect x={176} y={344} width={333} height={184} rx={3} fill="#fbfaf5" />
            <path d="M 210 546 L 200 586 M 476 546 L 486 586 M 190 586 L 496 586" strokeWidth={5} />
            <text x={342} y={450} fontSize={26} textAnchor="middle" stroke="none" fill="#1d1d1f">
                🧑‍💻 + 📈 + 🧮 = success
            </text>
            <path d="M 211 478 Q 342 490 475 478" stroke="#8a8f96" strokeWidth={2} />
            <rect x={414} y={322} width={44} height={8} rx={4} fill="#d64545" stroke="none" />
        </g>
    );
}

function Desk({
    offset,
    pcOn,
    showPcFiles,
    pcDisplayFile,
    onTogglePc,
    disabled,
}: {
    offset: number;
    pcOn: boolean;
    showPcFiles: boolean;
    pcDisplayFile: PcFileName | null;
    onTogglePc: () => void;
    disabled: boolean;
}) {
    return (
        <g>
            <path d={`M 560 ${702 + offset} L 598 ${702 + offset} L 603 916 L 566 916 Z`} fill="#aeb2b4" />
            <path d={`M 1007 ${702 + offset} L 1045 ${702 + offset} L 1050 916 L 1013 916 Z`} fill="#aeb2b4" />
            <path d="M 510 916 L 650 916 L 661 930 L 500 930 Z" fill="#9da2a5" />
            <path d="M 963 916 L 1103 916 L 1114 930 L 953 930 Z" fill="#9da2a5" />
            <path d="M 520 918 L 638 918 M 973 918 L 1091 918" stroke="#d4d7d8" strokeWidth={3} />
            <g transform={`translate(0 ${offset})`}>
                <path d="M 520 638 L 1084 638 L 1135 702 L 480 702 Z" fill="#f7f6f0" />
                <path
                    d="M 560 702 L 598 702 L 598 720 L 560 720 Z M 1007 702 L 1045 702 L 1045 720 L 1007 720 Z"
                    fill="#888e91"
                />
                <rect x={760} y={435} width={205} height={142} rx={9} fill="#292c36" />
                <PcScreen pcOn={pcOn} showFiles={showPcFiles} displayFile={pcDisplayFile} />
                <path d="M 861 578 L 861 615 M 826 620 L 896 620 L 909 638 L 813 638 Z" fill="#7f8589" />
                <path d="M 667 621 L 753 621 L 765 637 L 654 637 Z" fill="#d7d4cb" />
                <rect x={680} y={545} width={45} height={75} rx={4} fill="#45484f" />
                <path d="M 691 560 L 713 560 M 691 571 L 713 571" stroke="#777e86" strokeWidth={3} />
                {pcOn && <circle cx={702.5} cy={597.5} r={13} fill="#7ef5d0" stroke="none" filter="url(#soft-light)" />}
                <SvgButton
                    x={693}
                    y={588}
                    width={19}
                    height={19}
                    label="PC power"
                    pressed={pcOn}
                    onClick={onTogglePc}
                    disabled={disabled}
                    fill={pcOn ? '#7ef5d0' : '#292c36'}
                >
                    <path
                        d="M 702.5 591 L 702.5 598 M 698 594 A 6 6 0 1 0 707 594"
                        stroke={pcOn ? '#23584c' : '#c8e3dc'}
                        strokeWidth={2}
                    />
                </SvgButton>
            </g>
        </g>
    );
}

function PcScreen({
    pcOn,
    showFiles,
    displayFile,
}: {
    pcOn: boolean;
    showFiles: boolean;
    displayFile: PcFileName | null;
}) {
    return (
        <g>
            <rect x={775} y={450} width={175} height={111} rx={3} fill={pcOn ? '#496d7c' : '#000000'} />
            {pcOn && !showFiles && !displayFile && (
                <>
                    <text x={786} y={468} fontSize={10} fill="#d9eee8" stroke="none" fontFamily="monospace">
                        FINANCE OS
                    </text>
                    <path
                        d="M 786 477 L 798 477"
                        stroke="#c8e3dc"
                        strokeWidth={2}
                        className="motion-safe:animate-pc-cursor"
                    />
                </>
            )}
            {pcOn && showFiles && (
                <>
                    <text x={781} y={463} fontSize={8} fill="#d9eee8" stroke="none" fontFamily="monospace">
                        PC FILES
                    </text>
                    {PC_FILE_NAMES.map((fileName, index) => {
                        const y = 468 + index * 14;
                        return (
                            <g key={fileName}>
                                <text
                                    x={786}
                                    y={y + 10}
                                    fontSize={8}
                                    fill="#e1f4ef"
                                    stroke="none"
                                    fontFamily="monospace"
                                >
                                    {fileName}
                                </text>
                            </g>
                        );
                    })}
                </>
            )}
            {pcOn && displayFile && (
                <>
                    <text x={781} y={462} fontSize={7} fill="#d9eee8" stroke="none" fontFamily="monospace">
                        {displayFile}
                    </text>
                    {PC_FILES[displayFile].map((line, index) => (
                        <text
                            key={`${displayFile}-${index}`}
                            x={781}
                            y={477 + index * 9}
                            fontSize={8}
                            fill="#e1f4ef"
                            stroke="none"
                            fontFamily="monospace"
                        >
                            {line}
                        </text>
                    ))}
                </>
            )}
        </g>
    );
}

function Safe({
    code,
    opened,
    ebitCollected,
    onCollect,
    onDigit,
    onClear,
    onBackspace,
    onSubmit,
    disabled,
}: {
    code: string;
    opened: boolean;
    ebitCollected: boolean;
    onCollect: (source: DOMRect | null) => void;
    onDigit: (digit: string) => void;
    onClear: () => void;
    onBackspace: () => void;
    onSubmit: () => void;
    disabled: boolean;
}) {
    const bagRef = useRef<SVGGElement>(null);

    return (
        <g>
            <rect x={1000} y={400} width={320} height={245} rx={12} fill="#777d82" />
            <rect x={1017} y={417} width={286} height={211} rx={10} fill="#aeb4b6" />
            <circle cx={1043} cy={443} r={5} fill="#555b60" />
            <circle cx={1277} cy={443} r={5} fill="#555b60" />
            <circle cx={1043} cy={602} r={5} fill="#555b60" />
            <circle cx={1277} cy={602} r={5} fill="#555b60" />
            <text x={1104} y={472} fontSize={18} textAnchor="middle" stroke="none" fill="#303438">
                SAFE
            </text>
            {opened ? (
                <>
                    <rect x={1028} y={484} width={153} height={128} rx={4} fill="#27292b" />
                    <path d="M 1181 486 L 1202 470 L 1202 610 L 1181 596 Z" fill="#777d82" />
                    {!ebitCollected && (
                        <SvgButton
                            x={1060}
                            y={500}
                            width={86}
                            height={108}
                            label="Collect EBIT"
                            onClick={() => onCollect(bagRef.current?.getBoundingClientRect() ?? null)}
                            disabled={disabled}
                            fill="transparent"
                        >
                            <EbitTreasure bagRef={bagRef} />
                        </SvgButton>
                    )}
                    <rect x={1216} y={480} width={78} height={34} rx={4} fill="#292c36" />
                    <text x={1255} y={503} fontSize={16} textAnchor="middle" stroke="none" fill="#9fe7bd">
                        OPEN
                    </text>
                </>
            ) : (
                <>
                    <rect x={1028} y={484} width={153} height={128} rx={4} fill="#8d9698" />
                    <path d="M 1040 498 L 1169 498 M 1040 598 L 1169 598" stroke="#6b7476" strokeWidth={2} />
                    <rect x={1208} y={474} width={94} height={145} rx={6} fill="#565d61" />
                    <rect x={1216} y={482} width={78} height={31} rx={4} fill="#292c36" />
                    <text x={1255} y={503} fontSize={19} textAnchor="middle" stroke="none" fill="#9fe7bd">
                        {code.padEnd(4, '-')}
                    </text>
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((key, index) => {
                        const column = index % 3;
                        const row = Math.floor(index / 3);
                        return (
                            <SvgButton
                                key={key}
                                x={1212 + column * 29}
                                y={520 + row * 19}
                                width={27}
                                height={16}
                                label={key === 'C' ? 'Clear code' : key === '⌫' ? 'Delete last digit' : `Enter ${key}`}
                                onClick={() => {
                                    if (key === 'C') onClear();
                                    else if (key === '⌫') onBackspace();
                                    else onDigit(key);
                                }}
                                disabled={disabled}
                                fill="#d7d4cb"
                            >
                                <text
                                    x={1225 + column * 29}
                                    y={532 + row * 19}
                                    textAnchor="middle"
                                    fontSize={12}
                                    fill="#292c36"
                                    stroke="none"
                                >
                                    {key}
                                </text>
                            </SvgButton>
                        );
                    })}
                    <SvgButton
                        x={1212}
                        y={599}
                        width={86}
                        height={16}
                        label="Unlock safe"
                        onClick={onSubmit}
                        disabled={disabled}
                        fill="#4f7d4a"
                    >
                        <text x={1255} y={611} textAnchor="middle" fontSize={10} fill="#fffdf4" stroke="none">
                            OPEN
                        </text>
                    </SvgButton>
                </>
            )}
        </g>
    );
}

function EbitTreasure({ bagRef }: { bagRef?: Ref<SVGGElement> }) {
    return (
        <g pointerEvents="none">
            <ellipse
                cx={1104}
                cy={554}
                rx={76}
                ry={69}
                fill="url(#ebit-glow)"
                stroke="none"
                className="motion-safe:animate-pulse"
            />
            <g ref={bagRef}>
                <EbitBag />
            </g>
            <g fill="#fff9d6" stroke="none" className="motion-safe:animate-pulse">
                <path d="M 1137 507 L 1140 518 L 1151 521 L 1140 524 L 1137 535 L 1134 524 L 1123 521 L 1134 518 Z" />
                <path d="M 1074 521 L 1076 527 L 1082 529 L 1076 531 L 1074 537 L 1072 531 L 1066 529 L 1072 527 Z" />
                <path d="M 1141 570 L 1143 576 L 1149 578 L 1143 580 L 1141 586 L 1139 580 L 1133 578 L 1139 576 Z" />
            </g>
        </g>
    );
}

function ExitDoor({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
    return (
        <g>
            <SvgButton
                x={1332}
                y={360}
                width={206}
                height={294}
                label="Exit door"
                onClick={onClick}
                disabled={disabled}
                fill="transparent"
            >
                <rect x={1340} y={365} width={190} height={285} fill="#28292d" />
                <path d="M 1440 365 L 1440 650" stroke="#505157" strokeWidth={3} />
                <circle cx={1370} cy={516} r={8} fill="#d4b366" />
            </SvgButton>
            <ExitSign />
            <path d="M 1322 650 L 1548 650" strokeWidth={6} />
        </g>
    );
}

function ExitSign({ glowing = false }: { glowing?: boolean }) {
    return (
        <g style={glowing ? { filter: 'drop-shadow(0 0 10px #66e89b)' } : undefined}>
            <rect x={1364} y={286} width={142} height={50} rx={5} fill="#3f7a58" stroke={INK} strokeWidth={4} />
            <circle cx={1390} cy={309} r={10} fill="#fffdf4" stroke="none" />
            <path
                d="M 1390 320 L 1390 328 M 1390 322 L 1380 330 M 1390 322 L 1401 329"
                stroke="#fffdf4"
                strokeWidth={4}
            />
            <path d="M 1413 311 L 1486 311 M 1475 301 L 1486 311 L 1475 321" stroke="#fffdf4" strokeWidth={5} />
        </g>
    );
}

function ExitConfirmation({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
    return (
        <g role="dialog" aria-modal="true" aria-label="Confirm leaving the room">
            <rect x={-3000} y={-4000} width={7600} height={8000} fill="#1d1d1f" opacity={0.65} stroke="none" />
            <rect x={430} y={350} width={740} height={300} rx={12} fill="#fbfaf5" stroke={INK} strokeWidth={5} />
            <text
                x={800}
                y={430}
                textAnchor="middle"
                fontFamily="Patrick Hand, sans-serif"
                fontSize={42}
                fill={INK}
                stroke="none"
            >
                Do you really want to leave?
            </text>
            <SvgButton x={560} y={525} width={190} height={72} label="Yes, leave" onClick={onLeave} fill="#a7443f">
                <text x={655} y={570} textAnchor="middle" fontSize={32} fill="#fffdf4" stroke="none">
                    Yes
                </text>
            </SvgButton>
            <SvgButton x={850} y={525} width={190} height={72} label="No, stay" onClick={onStay} fill="#4f7d4a">
                <text x={945} y={570} textAnchor="middle" fontSize={32} fill="#fffdf4" stroke="none">
                    No
                </text>
            </SvgButton>
        </g>
    );
}

function SvgButton({
    x,
    y,
    width,
    height,
    label,
    onClick,
    disabled = false,
    pressed,
    fill,
    children,
}: {
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    onClick: () => void;
    disabled?: boolean;
    pressed?: boolean;
    fill: string;
    children: ReactNode;
}) {
    return (
        <g
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-disabled={disabled}
            aria-pressed={pressed}
            onClick={disabled ? undefined : onClick}
            onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
                if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onClick();
                }
            }}
            className="group cursor-pointer outline-none"
        >
            <rect
                x={x - 3}
                y={y - 3}
                width={width + 6}
                height={height + 6}
                rx={5}
                fill="none"
                stroke="#ffb627"
                strokeWidth={6}
                opacity={0}
                className={
                    disabled
                        ? undefined
                        : 'transition-opacity duration-150 group-hover:opacity-90 group-focus-visible:opacity-90'
                }
            />
            <rect x={x} y={y} width={width} height={height} rx={4} fill={fill} stroke={INK} strokeWidth={2} />
            {children}
        </g>
    );
}
