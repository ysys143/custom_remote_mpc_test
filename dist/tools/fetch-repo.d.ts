import { z } from "zod";
/**
 * Creates the clone_repository MCP tool definition.
 * Orchestrates git clone + cache to avoid redundant clones.
 */
export declare function createFetchRepoTool(token: string): Promise<{
    name: string;
    description: string;
    schema: {
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    };
    handler: (params: {
        owner: string;
        repo: string;
        branch?: string;
    }) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
    }>;
}>;
//# sourceMappingURL=fetch-repo.d.ts.map