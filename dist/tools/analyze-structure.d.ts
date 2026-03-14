import { z } from "zod";
declare const analyzeStructureSchema: z.ZodObject<{
    owner: z.ZodString;
    repo: z.ZodString;
    branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    filepath: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    owner: string;
    repo: string;
    branch: string;
    filepath?: string | undefined;
}, {
    owner: string;
    repo: string;
    branch?: string | undefined;
    filepath?: string | undefined;
}>;
export declare function createAnalyzeStructureTool(_token: string): Promise<{
    name: string;
    description: string;
    schema: z.ZodObject<{
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        filepath: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        owner: string;
        repo: string;
        branch: string;
        filepath?: string | undefined;
    }, {
        owner: string;
        repo: string;
        branch?: string | undefined;
        filepath?: string | undefined;
    }>;
    handler: (params: z.infer<typeof analyzeStructureSchema>) => Promise<{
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
export {};
//# sourceMappingURL=analyze-structure.d.ts.map