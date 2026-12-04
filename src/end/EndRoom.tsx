export type Outcome = 'won' | 'lost';

const banknotes = [
    { x: 70, y: 80, delay: -1.2, duration: 7.8 },
    { x: 250, y: 790, delay: -5.3, duration: 9.1 },
    { x: 430, y: 190, delay: -3.1, duration: 8.4 },
    { x: 610, y: 900, delay: -6.8, duration: 9.6 },
    { x: 790, y: 40, delay: -2.4, duration: 8.8 },
    { x: 970, y: 720, delay: -7.2, duration: 7.9 },
    { x: 1150, y: 260, delay: -4.1, duration: 9.3 },
    { x: 1330, y: 850, delay: -1.8, duration: 8.2 },
    { x: 1510, y: 130, delay: -5.9, duration: 9.7 },
    { x: 165, y: 510, delay: -7.7, duration: 8.6 },
    { x: 345, y: 40, delay: -2.9, duration: 9.4 },
    { x: 525, y: 680, delay: -5.1, duration: 7.7 },
    { x: 705, y: 350, delay: -0.8, duration: 9.2 },
    { x: 885, y: 960, delay: -4.6, duration: 8.1 },
    { x: 1065, y: 100, delay: -6.4, duration: 8.9 },
    { x: 1245, y: 580, delay: -3.6, duration: 9.5 },
    { x: 1425, y: 390, delay: -0.5, duration: 8.3 },
];

export default function EndRoom({ outcome }: { outcome: Outcome }) {
    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="group"
            aria-label="End of game"
        >
            <rect x={-3000} y={-4000} width={7600} height={8000} fill="#232326" />
            {outcome === 'won' && (
                <g aria-hidden="true">
                    {banknotes.map(({ x, y, delay, duration }) => (
                        <g key={x} transform={`translate(${x} ${y})`} opacity="0.88">
                            <g
                                className="motion-safe:animate-money-fall"
                                style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}
                            >
                                <rect
                                    x={-67}
                                    y={-38}
                                    width={134}
                                    height={76}
                                    rx={5}
                                    fill="#78a96b"
                                    stroke="#d8e6a8"
                                    strokeWidth={4}
                                />
                                <rect
                                    x={-57}
                                    y={-28}
                                    width={114}
                                    height={56}
                                    rx={2}
                                    fill="none"
                                    stroke="#d8e6a8"
                                    strokeWidth={2}
                                />
                                <circle cx={0} cy={0} r={22} fill="#d8e6a8" />
                                <text
                                    x={0}
                                    y={10}
                                    textAnchor="middle"
                                    fontFamily="sans-serif"
                                    fontSize={30}
                                    fontWeight="bold"
                                    fill="#42613d"
                                    className="select-none"
                                >
                                    $
                                </text>
                            </g>
                        </g>
                    ))}
                </g>
            )}
            <g role="status" aria-live="polite">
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
                        : 'You chose to leave without the treasure.'}
                </text>
            </g>
        </svg>
    );
}
