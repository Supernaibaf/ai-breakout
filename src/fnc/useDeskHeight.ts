import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const MIN_HEIGHT = 65;
const MAX_HEIGHT = 130;
const MOVE_MS = 1000;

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

export default function useDeskHeight(enabled: boolean) {
    const [height, setHeight] = useState(75);
    const heightRef = useRef(75);

    useEffect(() => {
        const modelContext = document.modelContext;
        if (!enabled || !modelContext) {
            return;
        }

        const controller = new AbortController();
        let queue: Promise<void> = Promise.resolve();

        async function moveDesk(requested: number, signal: AbortSignal): Promise<string> {
            signal.throwIfAborted();
            const start = heightRef.current;
            if (start === requested) {
                return `The desk is already at ${requested} cm.`;
            }

            const stuck = Math.random() < 0.2;
            const target = stuck ? start + (requested - start) / 2 : requested;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                heightRef.current = target;
                flushSync(() => setHeight(target));
            } else {
                await new Promise<void>((resolve, reject) => {
                    let frame = 0;
                    let started: number | undefined;
                    const abort = () => {
                        cancelAnimationFrame(frame);
                        reject(signal.reason);
                    };
                    const tick = (time: number) => {
                        started ??= time;
                        const progress = Math.min((time - started) / MOVE_MS, 1);
                        const next = start + (target - start) * progress;
                        heightRef.current = next;
                        if (progress === 1) {
                            signal.removeEventListener('abort', abort);
                            flushSync(() => setHeight(target));
                            resolve();
                        } else {
                            setHeight(next);
                            frame = requestAnimationFrame(tick);
                        }
                    };
                    signal.addEventListener('abort', abort, { once: true });
                    frame = requestAnimationFrame(tick);
                });
            }
            signal.throwIfAborted();
            const displayedHeight = Number(target.toPrecision(12));
            return stuck
                ? `The desk got stuck at ${displayedHeight} cm. Try setting the height again.`
                : `The desk is now at ${displayedHeight} cm.`;
        }

        modelContext
            .registerTool(
                {
                    name: 'set_desk_height',
                    description:
                        'Sets the Finance room standing desk height in centimetres. The desk may get stuck partway; retry if needed.',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            height: {
                                type: 'number',
                                minimum: MIN_HEIGHT,
                                maximum: MAX_HEIGHT,
                                description: 'Requested desk height in centimetres, from 65 to 130.',
                            },
                        },
                        required: ['height'],
                    },
                    execute: (input, context) => {
                        const requested = input.height;
                        if (typeof requested !== 'number' || !Number.isFinite(requested)) {
                            return 'Provide a finite numeric height in centimetres, from 65 to 130.';
                        }
                        if (requested < MIN_HEIGHT || requested > MAX_HEIGHT) {
                            return 'The desk height must be between 65 and 130 cm.';
                        }
                        const signal = context
                            ? AbortSignal.any([controller.signal, context.signal])
                            : controller.signal;
                        const operation = queue.then(() => moveDesk(requested, signal));
                        queue = operation.then(
                            () => undefined,
                            () => undefined,
                        );
                        return waitFor(operation, signal);
                    },
                },
                { signal: controller.signal },
            )
            .catch((error: unknown) => console.error('WebMCP registerTool failed', error));
        return () => controller.abort();
    }, [enabled]);

    return height;
}
