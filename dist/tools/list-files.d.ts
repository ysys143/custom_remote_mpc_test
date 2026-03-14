import { z } from "zod";
/**
 * Creates the list_files MCP tool definition.
 * Lists files in a cached repository with optional glob filtering.
 */
export declare function createListFilesTool(_token: string): Promise<{
    name: string;
    description: string;
    schema: {
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        path: z.ZodOptional<z.ZodString>;
        filter: z.ZodOptional<z.ZodString>;
        max_depth: z.ZodOptional<z.ZodNumber>;
    };
    handler: (params: {
        owner: string;
        repo: string;
        branch?: string;
        path?: string;
        filter?: string;
        max_depth?: number;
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
//# sourceMappingURL=list-files.d.ts.map