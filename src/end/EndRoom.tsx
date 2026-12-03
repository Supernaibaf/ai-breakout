export type Outcome = 'won' | 'lost';

export default function EndRoom({ outcome }: { outcome: Outcome }) {
    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="End of game"
        >
            <g role="status" aria-live="polite">
                <rect x={-3000} y={-4000} width={7600} height={8000} fill="#232326" />
                <text
                    x={800}
                    y={455}
                    textAnchor="middle"
                    fontFamily="Patrick Hand, sans-serif"
                    fontSize={88}
                    fill="#fbfaf5"
                >
                    {outcome === 'won' ? 'YOU WON' : 'YOU LOST'}
                </text>
                <text
                    x={800}
                    y={525}
                    textAnchor="middle"
                    fontFamily="Patrick Hand, sans-serif"
                    fontSize={38}
                    fill="#fbfaf5"
                >
                    {outcome === 'won'
                        ? 'You successfully stole the EBIT.'
                        : 'You chose to leave the Finance and Controlling room.'}
                </text>
            </g>
        </svg>
    );
}
