// Minimal types for the native WebMCP API (document/navigator.modelContext).
interface ModelContextTool {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (input: Record<string, unknown>, context?: { signal: AbortSignal }) => unknown | Promise<unknown>;
}

interface ModelContext {
    /** Resolves once registered; rejects e.g. for an invalid tool or a duplicate name. */
    registerTool(tool: ModelContextTool, options?: { signal?: AbortSignal }): Promise<void>;
    unregisterTool?(name: string): void;
}

// Optional: only present in browsers with WebMCP enabled.
interface Document {
    readonly modelContext?: ModelContext;
}

interface Navigator {
    readonly modelContext?: ModelContext;
}
