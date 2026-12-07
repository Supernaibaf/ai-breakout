import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { INK } from '../drawing/sketch';

type Point = readonly [number, number, number];
type Face = { points: Point[]; fill: string };

function box(x: number, y: number, z: number, width: number, height: number, depth: number, fill: string): Face[] {
    const a: Point = [x, y, z];
    const b: Point = [x + width, y, z];
    const c: Point = [x + width, y + height, z];
    const d: Point = [x, y + height, z];
    const e: Point = [x, y, z + depth];
    const f: Point = [x + width, y, z + depth];
    const g: Point = [x + width, y + height, z + depth];
    const h: Point = [x, y + height, z + depth];
    return [
        { points: [a, b, c, d], fill },
        { points: [e, h, g, f], fill },
        { points: [a, e, f, b], fill },
        { points: [d, c, g, h], fill },
        { points: [a, d, h, e], fill },
        { points: [b, f, g, c], fill },
    ];
}

const UPPER_FACES: Face[] = [
    ...box(-61, -2, -45, 122, 15, 90, '#475e79'),
    ...box(-7, 14, -7, 14, 27, 14, '#777d82'),
    ...box(-50, -155, 32, 100, 135, 9, '#33373d'),
    ...box(-42, -25, 35, 10, 37, 8, '#92999e'),
    ...box(32, -25, 35, 10, 37, 8, '#92999e'),
    ...[-1, 1].flatMap((side) => [
        ...box(side * 71 - 4, -47, -5, 8, 55, 12, '#92999e'),
        ...box(side * 71 - 10, -53, -30, 20, 8, 68, '#30343a'),
    ]),
];

function ChairTop({ angle }: { angle: number }) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    function project([x, y, z]: Point) {
        const depth = -x * sin + z * cos;
        return { x: x * cos + z * sin, y: y + depth * 0.32, depth };
    }
    const faces = UPPER_FACES.map((face) => {
        const projected = face.points.map(project);
        return {
            ...face,
            depth: projected.reduce((sum, point) => sum + point.depth, 0) / projected.length,
            outline: projected.map((point) => `${point.x},${point.y}`).join(' '),
        };
    });
    // oxlint-disable-next-line unicorn/no-array-sort -- The project targets ES2022.
    faces.sort((a, b) => b.depth - a.depth);

    return (
        <g strokeWidth={2}>
            {faces.map((face, index) => (
                <polygon key={index} points={face.outline} fill={face.fill} />
            ))}
            {cos < 0 && (
                <path
                    d="M -43 -151 Q 0 -163 43 -151 Q 51 -147 50 -133 L 45 -37 Q 42 -17 0 -18 Q -42 -17 -45 -37 L -50 -133 Q -51 -147 -43 -151 Z"
                    transform={`matrix(${cos} ${-sin * 0.32} 0 1 ${32 * sin} ${32 * cos * 0.32})`}
                    fill="#3b4047"
                    stroke="#545960"
                />
            )}
            <path
                d="M -52 -43 Q 0 -51 52 -43 Q 61 -40 61 -30 L 61 31 Q 58 45 43 45 L -43 45 Q -58 45 -61 31 L -61 -30 Q -61 -40 -52 -43 Z"
                transform={`matrix(${cos} ${-sin * 0.32} ${sin} ${cos * 0.32} 0 -3)`}
                fill="#53769c"
                stroke="#3b526d"
            />
        </g>
    );
}

export default function OfficeChair({ disabled }: { disabled: boolean }) {
    const [pose, setPose] = useState({ x: 0, angle: Math.PI });
    const poseRef = useRef(pose);
    const frameRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        };
    }, []);

    function roll() {
        if (disabled) return;
        if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        const from = poseRef.current;
        const direction = Math.random() < 0.5 ? -1 : 1;
        const targetX = from.x + direction * (480 + Math.random() * 600);
        const targetAngle = from.angle + direction * Math.PI * 4;

        function update(x: number, angle: number) {
            poseRef.current = { x, angle };
            setPose(poseRef.current);
        }

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            update(targetX, from.angle);
            return;
        }
        const start = performance.now();
        function animate(now: number) {
            const progress = Math.min((now - start) / 2400, 1);
            const eased = 1 - (1 - progress) ** 3;
            update(from.x + (targetX - from.x) * eased, from.angle + (targetAngle - from.angle) * eased);
            frameRef.current = progress < 1 ? requestAnimationFrame(animate) : null;
        }
        frameRef.current = requestAnimationFrame(animate);
    }

    const offScreen = 830 + pose.x < -100 || 830 + pose.x > 1700;

    return (
        <g
            transform={`translate(${830 + pose.x} 805)`}
            role="button"
            tabIndex={disabled || offScreen ? -1 : 0}
            aria-label="Spin and roll office chair"
            aria-disabled={disabled}
            aria-hidden={offScreen}
            onClick={roll}
            onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    roll();
                }
            }}
            className="group cursor-pointer outline-none"
        >
            <rect
                x={-108}
                y={-170}
                width={216}
                height={330}
                rx={16}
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
            <ellipse cx={0} cy={134} rx={111} ry={24} fill="#74777b" stroke="none" opacity={0.18} />
            <g stroke={INK} strokeWidth={3}>
                {[0, 1, 2, 3, 4].map((spoke) => {
                    const angle = (spoke / 5) * Math.PI * 2 - Math.PI / 2;
                    const x = Math.cos(angle) * 98;
                    const y = 107 + Math.sin(angle) * 32;
                    return (
                        <g key={spoke}>
                            <path d={`M -8 96 L ${x - 7} ${y} L ${x + 7} ${y + 10} L 8 110 Z`} fill="#b1b7bb" />
                            <rect x={x - 10} y={y + 8} width={20} height={26} rx={8} fill="#25292e" />
                            <path d={`M ${x} ${y + 12} L ${x} ${y + 30}`} stroke="#50565e" strokeWidth={2} />
                        </g>
                    );
                })}
                <path d="M -10 32 L 10 32 L 12 102 Q 0 112 -12 102 Z" fill="#aeb5bb" />
                <path d="M -4 42 L -4 92" stroke="#d8dde0" strokeWidth={3} />
                <ChairTop angle={pose.angle} />
            </g>
            <rect x={-100} y={-165} width={200} height={315} fill="transparent" stroke="none" />
        </g>
    );
}
