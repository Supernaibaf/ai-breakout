import { useEffect, useState } from 'react';

export default function App() {
    const [rotation, setRotation] = useState(0);

    useEffect(() => {
        const mc = document.modelContext ?? navigator.modelContext;
        if (!mc) return;

        const controller = new AbortController();
        try {
            mc.registerTool(
                {
                    name: 'spin_hello_world',
                    description: 'Spin the "Hello, world" heading around once (360°).',
                    inputSchema: { type: 'object', properties: {} },
                    execute: () => {
                        setRotation((r) => r + 360);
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
