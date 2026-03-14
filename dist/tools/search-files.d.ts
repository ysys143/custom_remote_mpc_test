import { z } from "zod";
declare const searchFilesSchema: z.ZodObject<{
    owner: z.ZodString;
    repo: z.ZodString;
    branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    pattern: z.ZodString;
    type: z.ZodDefault<z.ZodOptional<z.ZodEnum<["filename", "content"]>>>;
}, "strip", z.ZodTypeAny, {
    owner: string;
    repo: string;
    branch: string;
    type: "filename" | "content";
    pattern: string;
}, {
    owner: string;
    repo: string;
    pattern: string;
    branch?: string | undefined;
    type?: "filename" | "content" | undefined;
}>;
export declare function createSearchFilesTool(_token: string): Promise<{
    name: string;
    description: string;
    schema: z.ZodObject<{
        owner: z.ZodString;
        repo: z.ZodString;
        branch: z.ZodDefault<z.ZodOptional<z.ZodString>>;
        pattern: z.ZodString;
        type: z.ZodDefault<z.ZodOptional<z.ZodEnum<["filename", "content"]>>>;
    }, "strip", z.ZodTypeAny, {
        owner: string;
        repo: string;
        branch: string;
        type: "filename" | "content";
        pattern: string;
    }, {
        owner: string;
        repo: string;
        pattern: string;
        branch?: string | undefined;
        type?: "filename" | "content" | undefined;
    }>;
    handler: (params: z.infer<typeof searchFilesSchema>) => Promise<{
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
//# sourceMappingURL=search-files.d.ts.map