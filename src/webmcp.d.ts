// Minimal types for the native WebMCP API (document/navigator.modelContext).
interface ModelContextTool {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (input: Record<string, unknown>) => unknown | Promise<unknown>;
}

interface ModelContext {
    registerTool(tool: ModelContextTool, options?: { signal?: AbortSignal }): void;
    unregisterTool?(name: string): void;
}

// Optional: only present in browsers with WebMCP enabled.
interface Document {
    readonly modelContext?: ModelContext;
}

interface Navigator {
    readonly modelContext?: ModelContext;
}
