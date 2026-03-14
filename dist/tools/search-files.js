"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSearchFilesTool = createSearchFilesTool;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
const fs_service_1 = require("../services/fs.service");
const searchFilesSchema = zod_1.z.object({
    owner: zod_1.z.string().describe("Repository owner"),
    repo: zod_1.z.string().describe("Repository name"),
    branch: zod_1.z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
    pattern: zod_1.z.string().describe("Regex pattern or glob to search"),
    type: zod_1.z
        .enum(["filename", "content"])
        .optional()
        .default("filename")
        .describe("Search type: filename or content"),
});
async function createSearchFilesTool(_token) {
    return {
        name: "search_files",
        description: "Search files by name or content in a cached repository",
        schema: searchFilesSchema,
        handler: async (params) => {
            const branch = params.branch || "main";
            const repoId = cache_service_1.CacheService.buildRepoId(params.owner, params.repo, branch);
            const localPath = cache_service_1.cacheService.get(repoId);
            if (!localPath) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Repository not cached. Call fetch_repo first with owner="${params.owner}", repo="${params.repo}", branch="${branch}"`,
                        },
                    ],
                    isError: true,
                };
            }
            try {
                const regex = new RegExp(params.pattern);
                const results = [];
                if (params.type === "filename") {
                    const files = await fs_service_1.fsService.walkDirectory(localPath);
                    for (const file of files) {
                        if (!file.isDirectory && regex.test(file.name)) {
                            results.push({ file: file.path, matches: [file.name] });
                        }
                    }
                }
                else {
                    const files = await fs_service_1.fsService.walkDirectory(localPath);
                    const ignoreDirs = [".git", "node_modules", ".venv", "dist"];
                    for (const file of files) {
                        if (!file.isDirectory &&
                            !ignoreDirs.some((dir) => file.path.includes(dir))) {
                            try {
                                const content = fs.readFileSync(path.join(localPath, file.path), "utf8");
                                const matches = content.match(regex);
                                if (matches) {
                                    results.push({ file: file.path, matches: Array.from(matches) });
                                }
                            }
                            catch {
                                // Skip unreadable files
                            }
                        }
                    }
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: results.length > 0
                                ? `Found ${results.length} matches for "${params.pattern}":\n${results.map((r) => `${r.file}: ${r.matches.join(", ")}`).join("\n")}`
                                : `No matches found for "${params.pattern}".`,
                        },
                    ],
                };
            }
            catch (err) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Search failed: ${err.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        },
    };
}
//# sourceMappingURL=search-files.js.map