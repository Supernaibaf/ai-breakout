import { useLayoutEffect, useRef } from 'react';
import { INK } from '../drawing/sketch';

export function EbitBag() {
    return (
        <g>
            <path
                d="M 1090 527 C1085 519 1088 512 1096 505 L 1115 505 C1123 512 1125 519 1120 527 C1137 539 1145 554 1141 573 C1137 593 1121 603 1104 603 C1086 603 1070 593 1066 573 C1062 554 1073 539 1090 527 Z"
                fill="#cfaa71"
                stroke="#815f39"
                strokeWidth={3}
            />
            <path
                d="M 1090 527 Q1105 535 1120 527 M 1098 505 Q1105 512 1113 505"
                fill="none"
                stroke="#815f39"
                strokeWidth={3}
            />
            <path d="M 1076 552 Q1070 570 1079 584" fill="none" stroke="#f4dcaa" strokeWidth={3} />
            <text x={1104} y={570} fontSize={17} fontWeight="bold" textAnchor="middle" stroke="none" fill="#634721">
                EBIT
            </text>
        </g>
    );
}

export default function HeldTreasure({ source }: { source: DOMRect | null }) {
    const bagRef = useRef<SVGSVGElement>(null);
    const handRef = useRef<SVGSVGElement>(null);

    useLayoutEffect(() => {
        const bag = bagRef.current;
        const hand = handRef.current;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (!bag || !hand || !source || motion.matches) return;

        const target = bag.getBoundingClientRect();
        if (!target.width || !target.height) return;
        const x = source.left + source.width / 2 - (target.left + target.width / 2);
        const y = source.top + source.height / 2 - (target.top + target.height / 2);
        const animations = [
            bag.animate(
                [
                    {
                        transform: `translate(${x}px, ${y}px) scale(${source.width / target.width}, ${source.height / target.height})`,
                    },
                    { transform: 'translate(0, 0) scale(1)' },
                ],
                { duration: 850, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' },
            ),
            hand.animate([{ opacity: 0 }, { opacity: 1 }], {
                duration: 250,
                delay: 600,
                fill: 'backwards',
            }),
        ];
        function stopForReducedMotion(event: MediaQueryListEvent) {
            if (event.matches) animations.forEach((animation) => animation.cancel());
        }
        motion.addEventListener('change', stopForReducedMotion);
        return () => {
            motion.removeEventListener('change', stopForReducedMotion);
            animations.forEach((animation) => animation.cancel());
        };
    }, [source]);

    return (
        <div
            className="pointer-events-none fixed bottom-0 left-0 w-[min(240px,45vw,45vh)]"
            style={{ aspectRatio: '240 / 260' }}
            role="img"
            aria-label="A burglar's hand holding the collected EBIT bag"
        >
            <svg
                ref={bagRef}
                viewBox="1063 503 82 102"
                className="absolute"
                style={{ left: '37.5%', top: '29%', width: '46.7%', height: '50.7%', overflow: 'visible' }}
                aria-hidden="true"
            >
                <EbitBag />
            </svg>
            <svg ref={handRef} viewBox="0 0 240 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <g stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                    <path
                        d="M 0 260 L 0 218 Q 36 198 61 162 L 90 127 L 121 150 L 97 190 Q 67 237 42 260 Z"
                        fill="#343a44"
                    />
                    <path d="M 52 175 L 78 191" fill="none" stroke="#788291" strokeWidth={3} />
                    <path
                        d="M 88 136 Q 95 120 108 112 L 111 91 Q 111 82 118 82 Q 125 82 125 92 L 125 100 L 129 82 Q 131 74 138 76 Q 145 78 143 86 L 141 99 L 146 86 Q 150 79 156 82 Q 162 85 159 92 L 153 111 Q 149 124 136 130 L 119 151 Z"
                        fill="#3e4650"
                    />
                    <path
                        d="M 108 112 Q 117 107 125 113 M 125 100 L 123 109 M 141 99 L 137 111 M 153 104 L 148 113"
                        fill="none"
                        stroke="#89929a"
                        strokeWidth={2}
                    />
                </g>
            </svg>
        </div>
    );
}
