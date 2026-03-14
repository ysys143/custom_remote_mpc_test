import { z } from "zod";
declare const analyzeDependenciesSchema: z.ZodObject<{
    owner: z.ZodString;
    repo: z.ZodString;
    branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    owner: string;
    repo: string;
    branch: string;
}, {
    owner: string;
    repo: string;
    branch?: string | undefined;
}>;
export declare function createAnalyzeDependenciesTool(_token: string): Promise<{
    name: string;
    description: string;
    schema: z.ZodObject<{
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        owner: string;
        repo: string;
        branch: string;
    }, {
        owner: string;
        repo: string;
        branch?: string | undefined;
    }>;
    handler: (params: z.infer<typeof analyzeDependenciesSchema>) => Promise<{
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
//# sourceMappingURL=analyze-dependencies.d.ts.map