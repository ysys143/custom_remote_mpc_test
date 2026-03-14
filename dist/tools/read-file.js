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
exports.createReadFileTool = createReadFileTool;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
/**
 * Creates the read_file MCP tool definition.
 * Reads file contents from a cached repository with path traversal protection.
 */
async function createReadFileTool(_token) {
    return {
        name: "read_file",
        description: "Read contents of a file in the repository",
        schema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z
                .string()
                .optional()
                .default("main")
                .describe("Branch name (default: main)"),
            filePath: zod_1.z.string().describe("Path to file within the repository"),
        },
        handler: async (params) => {
            const branch = params.branch || "main";
            const repoId = cache_service_1.CacheService.buildRepoId(params.owner, params.repo, branch);
            const localPath = cache_service_1.cacheService.get(repoId);
            if (!localPath) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "Repository not cached. Please call clone_repository first.",
                        },
                    ],
                    isError: true,
                };
            }
            // Validate filePath doesn't escape the repository root
            const resolvedPath = path.normalize(path.join(localPath, params.filePath));
            if (!resolvedPath.startsWith(localPath)) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Error: filePath "${params.filePath}" escapes the repository root. Path traversal is not allowed.`,
                        },
                    ],
                    isError: true,
                };
            }
            // Check file exists
            if (!fs.existsSync(resolvedPath)) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Error: File not found at "${params.filePath}" in ${params.owner}/${params.repo}@${branch}.`,
                        },
                    ],
                    isError: true,
                };
            }
            const stat = fs.statSync(resolvedPath);
            if (stat.isDirectory()) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Error: "${params.filePath}" is a directory, not a file. Use list_files to browse directories.`,
                        },
                    ],
                    isError: true,
                };
            }
            // Read file contents
            const contents = fs.readFileSync(resolvedPath, "utf-8");
            const ext = path.extname(resolvedPath);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            filePath: params.filePath,
                            size: stat.size,
                            encoding: "utf-8",
                            extension: ext,
                            contents,
                        }, null, 2),
                    },
                ],
            };
        },
    };
}
//# sourceMappingURL=read-file.js.map