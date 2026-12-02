import { useEffect, useState } from 'react';

const wait = () => new Promise(resolve => setTimeout(() => {resolve(null);}, 5000));

export default function App() {
    const [rotation, setRotation] = useState(0);

    useEffect(() => {
        const mc = document.modelContext;
        if (!mc) return;

        const controller = new AbortController();
        try {
            mc.registerTool(
                {
                    name: 'spin_hello_world',
                    description: 'Spin the "Hello, world" heading around once (360°).',
                    inputSchema: { type: 'object', properties: {} },
                    execute: async () => {
                        setRotation((r) => r + 360);
                        await wait();
                        console.log("after the wait");
                        return 'Spun Hello, world around once';
                    },
                },
                { signal: controller.signal },
            );
        } catch (err) {
            console.error('WebMCP registerTool failed', err);
        }

        return () => {
            controller.abort();
            try {
                mc.unregisterTool?.('spin_hello_world');
            } catch {
                // already removed via signal
            }
        };
    }, []);

    return (
        <main className="flex min-h-screen items-center justify-center">
            <h1
                className="text-4xl font-bold transition-transform duration-1000 ease-in-out"
                style={{ transform: `rotate(${rotation}deg)` }}
            >
                Hello, world
            </h1>
        </main>
    );
}
