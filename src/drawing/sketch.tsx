/*
 * Shared hand-drawn style for all rooms: ink colour and SVG filters.
 * Each room renders <SketchDefs /> once inside its <svg> and references the filters by id.
 */

/** Ink colour for all outlines and text. */
export const INK = '#1d1d1f';

/** Shared filters: `hand-drawn`, `wash`, `soft-light` and `neon-glow`. */
export function SketchDefs() {
    return (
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
            <filter id="soft-light" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation={6} />
            </filter>
            <filter id="neon-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation={8} result="blur" />
                <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                </feMerge>
            </filter>
        </defs>
    );
}
