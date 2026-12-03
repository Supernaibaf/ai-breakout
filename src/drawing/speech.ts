/** Types and constants for `SpeechBubble`, kept apart so the component file only exports components. */

/** Which side of the tip the bubble sits on. */
export type Placement = 'above' | 'right' | 'below' | 'left';

/** All placements, in the order they are tried when the requested one does not fit. */
export const PLACEMENTS: readonly Placement[] = ['above', 'right', 'below', 'left'];

/**
 * A line spoken by an object. A new `id` replays the bubble's pop-in, even for the same text.
 * `placement` and `shift` (−1…1, moves the bubble along that side) default to centred above the tip.
 */
export type Speech = {
    id: number;
    text: string;
    tip: { x: number; y: number };
    placement?: Placement;
    shift?: number;
};

/** How long a speech bubble stays visible. */
export const SPEECH_MS = 4000;
