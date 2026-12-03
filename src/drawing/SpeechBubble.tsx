import { INK } from './sketch';
import { type Placement, PLACEMENTS } from './speech';

/** The viewBox all rooms draw in; bubbles stay inside it. */
const VIEW = { width: 1600, height: 1000, margin: 20 };
/** Distance between the bubble and the tip its tail points at. */
const GAP = 55;
/** Half the width of the tail where it meets the bubble. */
const TAIL = 22;

type Rect = { x: number; y: number; width: number; height: number };

/** Where the bubble would sit for a placement, before keeping it inside the viewBox. */
function bubbleRect(
    placement: Placement,
    tip: { x: number; y: number },
    width: number,
    height: number,
    shift: number,
): Rect {
    switch (placement) {
        case 'above':
            return { x: tip.x - width / 2 + (shift * width) / 3, y: tip.y - GAP - height, width, height };
        case 'below':
            return { x: tip.x - width / 2 + (shift * width) / 3, y: tip.y + GAP, width, height };
        case 'left':
            return { x: tip.x - GAP - width, y: tip.y - height / 2 + (shift * height) / 3, width, height };
        case 'right':
            return { x: tip.x + GAP, y: tip.y - height / 2 + (shift * height) / 3, width, height };
    }
}

function fitsInView({ x, y, width, height }: Rect) {
    const { margin } = VIEW;
    return x >= margin && y >= margin && x + width <= VIEW.width - margin && y + height <= VIEW.height - margin;
}

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

/** Bubble outline, drawn clockwise from the top-left corner, with the tail on the side facing the tip. */
function outlinePath(
    { x, y, width: w, height: h }: Rect,
    placement: Placement,
    tip: { x: number; y: number },
    r: number,
) {
    const tailX = clamp(tip.x, x + r + TAIL + 8, x + w - r - TAIL - 8);
    const tailY = clamp(tip.y, y + r + TAIL + 8, y + h - r - TAIL - 8);
    const top = placement === 'below' ? `H ${tailX - TAIL} L ${tip.x} ${tip.y} L ${tailX + TAIL} ${y} ` : '';
    const right = placement === 'left' ? `V ${tailY - TAIL} L ${tip.x} ${tip.y} L ${x + w} ${tailY + TAIL} ` : '';
    const bottom = placement === 'above' ? `H ${tailX + TAIL} L ${tip.x} ${tip.y} L ${tailX - TAIL} ${y + h} ` : '';
    const left = placement === 'right' ? `V ${tailY + TAIL} L ${tip.x} ${tip.y} L ${x} ${tailY - TAIL} ` : '';
    return [
        `M ${x + r} ${y}`,
        `${top}H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r}`,
        `${right}V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
        `${bottom}H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r}`,
        `${left}V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`,
    ].join(' ');
}

/**
 * Hand-drawn speech bubble beside `tip`, with its tail pointing at it. Text in `**…**` is bold. The bubble sits on the
 * requested side if it fits inside the viewBox, otherwise on the next side that does.
 */
export function SpeechBubble({
    text,
    tip,
    placement: requested,
    shift: requestedShift,
}: {
    text: string;
    tip: { x: number; y: number };
    placement?: Placement;
    shift?: number;
}) {
    const lines = wrapText(text, 18);
    const fontSize = 40;
    const lineHeight = 46;
    const padding = 30;
    const radius = 28;
    const width = 400;
    const height = 2 * padding + lines.length * lineHeight - (lineHeight - fontSize);
    const shift = requestedShift ?? 0;

    const start = PLACEMENTS.indexOf(requested ?? 'above');
    const order = PLACEMENTS.map((_, i) => PLACEMENTS[(start + i) % PLACEMENTS.length]);
    const placement = order.find((side) => fitsInView(bubbleRect(side, tip, width, height, shift))) ?? order[0];
    const unclamped = bubbleRect(placement, tip, width, height, shift);
    const rect = {
        ...unclamped,
        x: clamp(unclamped.x, VIEW.margin, VIEW.width - VIEW.margin - width),
        y: clamp(unclamped.y, VIEW.margin, VIEW.height - VIEW.margin - height),
    };

    return (
        <g
            pointerEvents="none"
            className="motion-safe:animate-bubble-pop"
            style={{ transformBox: 'view-box', transformOrigin: `${tip.x}px ${tip.y}px` }}
        >
            <path
                d={outlinePath(rect, placement, tip, radius)}
                filter="url(#hand-drawn)"
                fill="#fbfaf5"
                stroke={INK}
                strokeWidth={4}
                strokeLinejoin="round"
            />
            <text
                x={rect.x + width / 2}
                y={rect.y + padding + fontSize * 0.8}
                textAnchor="middle"
                fontFamily="'Patrick Hand', sans-serif"
                fontSize={fontSize}
                fill={INK}
            >
                {lines.map((line, index) => (
                    <tspan key={index} x={rect.x + width / 2} dy={index === 0 ? 0 : lineHeight}>
                        {line.flatMap((word, i) =>
                            word.map((part, j) => (
                                <tspan
                                    key={`${i}-${j}`}
                                    {...(part.bold && { fontWeight: 700, stroke: INK, strokeWidth: 1.2 })}
                                >
                                    {i > 0 && j === 0 ? ` ${part.text}` : part.text}
                                </tspan>
                            )),
                        )}
                    </tspan>
                ))}
            </text>
        </g>
    );
}

/** A run of text inside a word, bold or not; a word can mix both, e.g. "**Annika**'s". */
type Part = { text: string; bold: boolean };
type Word = Part[];

/** Splits text into words; `**` toggles bold anywhere, also across several words or inside one. */
function parseWords(text: string): Word[] {
    const words: Word[] = [];
    let current: Word = [];
    let bold = false;
    for (const segment of text.split(/(\*\*)/)) {
        if (segment === '**') {
            bold = !bold;
            continue;
        }
        for (const piece of segment.split(/(\s+)/)) {
            if (piece === '') {
                continue;
            }
            if (/^\s+$/.test(piece)) {
                if (current.length > 0) {
                    words.push(current);
                    current = [];
                }
                continue;
            }
            current.push({ text: piece, bold });
        }
    }
    if (current.length > 0) {
        words.push(current);
    }
    return words;
}

function wordLength(word: Word) {
    return word.reduce((sum, part) => sum + part.text.length, 0);
}

/**
 * Greedy word wrap; SVG text does not wrap by itself. Text between `**` markers is bold
 * (e.g. "Letter for **Giulia**"); the markers do not count towards the line length.
 */
function wrapText(text: string, maxChars: number): Word[][] {
    const lines: Word[][] = [];
    let length = 0;
    for (const word of parseWords(text)) {
        const last = lines.at(-1);
        const size = wordLength(word);
        if (last !== undefined && length + 1 + size <= maxChars) {
            last.push(word);
            length += 1 + size;
        } else {
            lines.push([word]);
            length = size;
        }
    }
    return lines;
}
