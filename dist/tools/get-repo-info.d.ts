import { z } from "zod";
/**
 * Creates the get_repo_info MCP tool definition.
 * Returns metadata about a cached repository: file count, size, languages.
 */
export declare function createGetRepoInfoTool(_token: string): Promise<{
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
        isError: boolean;
    } | {
        content: {
            type: "text";
            text: string;
        }[];
        isError?: undefined;
    }>;
}>;
//# sourceMappingURL=get-repo-info.d.ts.map