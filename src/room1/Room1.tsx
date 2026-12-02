/*
 * Room 1 — drawing plus the room's own interactions (the talking door).
 * Hand-drawn line style, one-point perspective in a 1600×1000 viewBox.
 * Back wall spans x 560–1040, y 220–760. The SVG uses `meet`, so the whole viewBox is always
 * visible; walls, floor and ceiling extend far beyond it to fill any extra screen space.
 */

import { type KeyboardEvent, useEffect, useState } from 'react';

const INK = '#1d1d1f';

/** How long a speech bubble stays visible. */
const SPEECH_MS = 4000;

/** A line spoken by an object. A new `id` replays the bubble's pop-in, even for the same text. */
type Speech = { id: number; text: string };

type Room1Props = {
    /** Lights on: lamp shines, neon code hidden. Lights off: room dark, neon code visible. */
    lightsOn: boolean;
    /** Door code shown as neon on the left wall when the lights are off. */
    neonCode: string;
};

export default function Room1({ lightsOn, neonCode }: Room1Props) {
    const [doorSpeech, setDoorSpeech] = useState<Speech>();

    useEffect(() => {
        if (!doorSpeech) {
            return;
        }
        const timeout = setTimeout(() => setDoorSpeech(undefined), SPEECH_MS);
        return () => clearTimeout(timeout);
    }, [doorSpeech]);

    function handleDoorClick() {
        setDoorSpeech((previous) => ({ id: (previous?.id ?? 0) + 1, text: "You can't unlock electronic locks." }));
    }

    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="A room with a locked door on the back wall, a light switch beside it and a lamp on the left wall."
        >
            <defs>
                {/* Slight wobble so lines look drawn by hand */}
                <filter id="hand-drawn">
                    <feTurbulence type="fractalNoise" baseFrequency={0.02} numOctaves={2} seed={3} />
                    <feDisplacementMap in="SourceGraphic" scale={4} />
                </filter>
                {/* Stronger wobble for the colour washes, so fills look like marker colouring */}
                <filter id="wash">
                    <feTurbulence type="fractalNoise" baseFrequency={0.012} numOctaves={2} seed={7} />
                    <feDisplacementMap in="SourceGraphic" scale={14} />
                </filter>
                <linearGradient id="lamp-light" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffd84d" stopOpacity={0.55} />
                    <stop offset="1" stopColor="#ffd84d" stopOpacity={0} />
                </linearGradient>
                <filter id="neon-glow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation={8} result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>

            {/* Colour washes under the ink lines */}
            <g filter="url(#wash)" opacity={0.9}>
                <polygon points="-3000,-4000 4600,-4000 4600,-1792 1040,220 560,220 -3000,-1792" fill="#f3e7cf" />
                <polygon points="-3000,-1792 560,220 560,760 -1943,3000 -3000,3000" fill="#b9d6e3" />
                <polygon points="4600,-1792 1040,220 1040,760 3543,3000 4600,3000" fill="#a6c8da" />
                <polygon points="560,220 1040,220 1040,760 560,760" fill="#d6e8ef" />
                <polygon points="-1943,3000 3543,3000 1040,760 560,760" fill="#d8b28a" />
                <polygon points="690,760 690,330 910,330 910,760" fill="#c4553b" />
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

                <Door onClick={handleDoorClick} />
                <LightSwitch on={lightsOn} />
                <WallLamp on={lightsOn} />
            </g>

            <rect
                x={-3000}
                y={-4000}
                width={7600}
                height={7000}
                fill="#0b1030"
                opacity={lightsOn ? 0 : 0.85}
                pointerEvents="none"
            />
            <NeonCode code={neonCode} visible={!lightsOn} />
            {/* Live region: screen readers announce what the door says */}
            <g aria-live="polite">{doorSpeech && <SpeechBubble key={doorSpeech.id} text={doorSpeech.text} />}</g>
        </svg>
    );
}

function Door({ onClick }: { onClick: () => void }) {
    function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onClick();
        }
    }

    return (
        <g
            role="button"
            tabIndex={0}
            aria-label="Door"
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
            <path d="M 690 760 L 690 330 L 910 330 L 910 760" />
            {/* Knob */}
            <circle cx={712} cy={556} r={8} fill="#f2c14e" />
        </g>
    );
}

function LightSwitch({ on }: { on: boolean }) {
    return (
        <g>
            <rect x={614} y={528} width={28} height={40} rx={3} fill="#fbfaf5" />
            <path d={on ? 'M 628 538 L 628 548' : 'M 628 548 L 628 558'} strokeWidth={5} />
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
        >
            {code}
        </text>
    );
}
