import { z } from "zod";
/**
 * Creates the read_file MCP tool definition.
 * Reads file contents from a cached repository with path traversal protection.
 */
export declare function createReadFileTool(_token: string): Promise<{
    name: string;
    description: string;
    schema: {
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        filePath: z.ZodString;
    };
    handler: (params: {
        owner: string;
        repo: string;
        branch?: string;
        filePath: string;
    }) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        isError: boolean;
    } | {
        content: {
            type: "text";
            text: string;
        }[];
        isError?: undefined;
    }>;
}>;
//# sourceMappingURL=read-file.d.ts.map