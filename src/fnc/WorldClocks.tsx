import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { INK } from '../drawing/sketch';

const REWIND_MS = 4000;
const CITIES = [
    { name: 'Zurich', timeZone: 'Europe/Zurich' },
    { name: 'Sofia', timeZone: 'Europe/Sofia' },
    { name: 'London', timeZone: 'Europe/London' },
    { name: 'Hong Kong', timeZone: 'Asia/Hong_Kong' },
].map((city) => ({
    ...city,
    formatter: new Intl.DateTimeFormat('en-GB', {
        timeZone: city.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }),
}));

function waitFor<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(signal.reason);
            return;
        }
        const abort = () => reject(signal.reason);
        signal.addEventListener('abort', abort, { once: true });
        promise.then(
            (value) => {
                signal.removeEventListener('abort', abort);
                resolve(value);
            },
            (error: unknown) => {
                signal.removeEventListener('abort', abort);
                reject(error);
            },
        );
    });
}

function waitForRewind(signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(signal.reason);
            return;
        }
        const timer = window.setTimeout(() => {
            signal.removeEventListener('abort', abort);
            resolve();
        }, REWIND_MS);
        const abort = () => {
            window.clearTimeout(timer);
            reject(signal.reason);
        };
        signal.addEventListener('abort', abort, { once: true });
    });
}

export default function WorldClocks({ enabled, lightsOn }: { enabled: boolean; lightsOn: boolean }) {
    const [now, setNow] = useState(() => Date.now());
    const [rewinding, setRewinding] = useState(false);
    const clocksRef = useRef<SVGGElement>(null);
    const runningRef = useRef(false);

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (!runningRef.current) {
                const current = Date.now();
                setNow((previous) =>
                    Math.floor(previous / 60000) === Math.floor(current / 60000) ? previous : current,
                );
            }
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!enabled) {
            return;
        }
        const modelContext = document.modelContext;
        if (!modelContext) {
            return;
        }

        const controller = new AbortController();
        let queue: Promise<void> = Promise.resolve();

        async function rewind(signal: AbortSignal) {
            signal.throwIfAborted();
            const clocks = clocksRef.current;
            if (!clocks) {
                throw new Error('The finance room clocks are unavailable.');
            }

            runningRef.current = true;
            flushSync(() => setNow(Date.now()));
            const animations: Animation[] = [];
            try {
                if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    flushSync(() => setRewinding(true));
                    await waitForRewind(signal);
                } else {
                    for (const hand of clocks.querySelectorAll<SVGGElement>('[data-clock-hand]')) {
                        const degrees = hand.dataset.clockHand === 'hour' ? -720 : -8640;
                        animations.push(
                            hand.animate(
                                [
                                    { transform: 'rotate(0deg)', transformOrigin: '0px 0px' },
                                    { transform: `rotate(${degrees}deg)`, transformOrigin: '0px 0px' },
                                ],
                                { duration: REWIND_MS, easing: 'linear' },
                            ),
                        );
                    }
                    await waitFor(Promise.all(animations.map((animation) => animation.finished)), signal);
                }
                signal.throwIfAborted();
            } finally {
                for (const animation of animations) {
                    animation.cancel();
                }
                runningRef.current = false;
                setRewinding(false);
                if (!controller.signal.aborted) {
                    setNow(Date.now());
                }
            }
        }

        modelContext
            .registerTool(
                {
                    name: 'turn_back_time',
                    description: 'Rewinds the Finance room clocks by 24 hours, then resumes the current local times.',
                    inputSchema: { type: 'object', properties: {} },
                    execute: (_input, context) => {
                        const signal = context
                            ? AbortSignal.any([controller.signal, context.signal])
                            : controller.signal;
                        const operation = queue.then(() => rewind(signal));
                        queue = operation.then(
                            () => undefined,
                            () => undefined,
                        );
                        return waitFor(operation, signal).then(
                            () => 'The clocks rewound 24 hours and show the current time.',
                        );
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [enabled]);

    return (
        <g ref={clocksRef}>
            {CITIES.map(({ name, formatter }, index) => {
                const time = formatter.format(now);
                const [hour, minute] = time.split(':').map(Number);
                const hourAngle = (hour % 12) * 30 + minute * 0.5;
                const minuteAngle = minute * 6;
                return (
                    <g
                        key={name}
                        transform={`translate(${580 + index * 120} 355)`}
                        role="img"
                        aria-label={`${name}, ${time}`}
                    >
                        <circle r={35} fill={INK} stroke={INK} strokeWidth={3} />
                        {[0, 90, 180, 270].map((angle) => (
                            <path
                                key={angle}
                                d="M 0 -29 L 0 -25"
                                transform={`rotate(${angle})`}
                                stroke={lightsOn ? '#fbfaf5' : '#55545a'}
                                strokeWidth={2}
                            />
                        ))}
                        <g transform={`rotate(${hourAngle})`}>
                            <g data-clock-hand="hour">
                                <path
                                    d="M 0 3 L 0 -17"
                                    stroke="#fbfaf5"
                                    strokeWidth={4}
                                    style={lightsOn ? undefined : { filter: 'drop-shadow(0 0 3px #d5fff1)' }}
                                />
                            </g>
                        </g>
                        <g transform={`rotate(${minuteAngle})`}>
                            <g data-clock-hand="minute">
                                <path
                                    d="M 0 4 L 0 -25"
                                    stroke="#fbfaf5"
                                    strokeWidth={2.5}
                                    style={lightsOn ? undefined : { filter: 'drop-shadow(0 0 3px #d5fff1)' }}
                                />
                            </g>
                        </g>
                        <circle r={3} fill="#fbfaf5" stroke="none" />
                        <text
                            y={58}
                            textAnchor="middle"
                            fontFamily="Patrick Hand, sans-serif"
                            fontSize={20}
                            fill={lightsOn ? INK : '#121320'}
                            stroke="none"
                        >
                            {name}
                        </text>
                    </g>
                );
            })}
            {rewinding && enabled && (
                <text
                    x={760}
                    y={312}
                    textAnchor="middle"
                    fontFamily="Patrick Hand, sans-serif"
                    fontSize={20}
                    fill={lightsOn ? INK : '#aaa9b1'}
                    stroke="none"
                >
                    Rewinding time...
                </text>
            )}
        </g>
    );
}
