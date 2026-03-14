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
exports.createAnalyzeStructureTool = createAnalyzeStructureTool;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
const fs_service_1 = require("../services/fs.service");
const tree_sitter_service_1 = require("../services/tree-sitter.service");
const analyzeStructureSchema = zod_1.z.object({
    owner: zod_1.z.string().describe("Repository owner"),
    repo: zod_1.z.string().describe("Repository name"),
    branch: zod_1.z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
    filepath: zod_1.z
        .string()
        .optional()
        .describe("Specific file path to analyze (omit for whole repo)"),
});
const SUPPORTED_EXTENSIONS = /\.(js|jsx|ts|tsx|py|go|rs|sh|bash)$/;
/**
 * Fallback regex patterns for shell scripts and unsupported languages.
 */
function regexFallback(code, language) {
    const symbols = [];
    const lines = code.split("\n");
    if (language === "sh" || language === "bash") {
        lines.forEach((line, idx) => {
            // Function definitions: function name() { or name() {
            const funcMatch = line.match(/^\s*(?:function\s+)?(\w+)\s*\(\)\s*\{/);
            if (funcMatch) {
                symbols.push({
                    type: "function",
                    name: funcMatch[1],
                    line: idx + 1,
                    column: 0,
                });
            }
        });
    }
    return symbols;
}
async function createAnalyzeStructureTool(_token) {
    return {
        name: "analyze_structure",
        description: "Analyze code structure using AST parsing (tree-sitter) with regex fallback",
        schema: analyzeStructureSchema,
        handler: async (params) => {
            const branch = params.branch || "main";
            const repoId = cache_service_1.CacheService.buildRepoId(params.owner, params.repo, branch);
            const localPath = cache_service_1.cacheService.get(repoId);
            if (!localPath) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "Repository not cached. Call fetch_repo first.",
                        },
                    ],
                    isError: true,
                };
            }
            try {
                let filesToAnalyze = [];
                if (params.filepath) {
                    // Single file
                    const fullPath = path.join(localPath, params.filepath);
                    if (!fs.existsSync(fullPath)) {
                        return {
                            content: [
                                {
                                    type: "text",
                                    text: `File not found: ${params.filepath}`,
                                },
                            ],
                            isError: true,
                        };
                    }
                    filesToAnalyze = [params.filepath];
                }
                else {
                    // All source files
                    const allFiles = await fs_service_1.fsService.walkDirectory(localPath);
                    filesToAnalyze = allFiles
                        .filter((f) => !f.isDirectory && SUPPORTED_EXTENSIONS.test(f.path))
                        .map((f) => f.path);
                }
                const allSymbols = {};
                for (const filepath of filesToAnalyze) {
                    try {
                        const fullPath = path.join(localPath, filepath);
                        const code = fs.readFileSync(fullPath, "utf8");
                        const ext = path.extname(filepath).slice(1);
                        let symbols = tree_sitter_service_1.treeService.parseFile(code, ext);
                        let method = "tree-sitter";
                        // Fallback if tree-sitter returns empty for shell scripts
                        if (symbols.length === 0) {
                            const fallback = regexFallback(code, ext);
                            if (fallback.length > 0) {
                                symbols = fallback;
                                method = "regex-fallback";
                            }
                        }
                        if (symbols.length > 0) {
                            allSymbols[filepath] = {
                                count: symbols.length,
                                symbols: symbols.slice(0, 50), // Limit to first 50
                                method,
                            };
                        }
                    }
                    catch {
                        // Skip files that cannot be read or parsed
                    }
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: `Code structure analysis:\n${JSON.stringify(allSymbols, null, 2)}`,
                        },
                    ],
                };
            }
            catch (err) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Analysis failed: ${err.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        },
    };
}
//# sourceMappingURL=analyze-structure.js.map