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
exports.createListFilesTool = createListFilesTool;
const path = __importStar(require("path"));
const zod_1 = require("zod");
const minimatch_1 = require("minimatch");
const cache_service_1 = require("../services/cache.service");
const fs_service_1 = require("../services/fs.service");
/**
 * Creates the list_files MCP tool definition.
 * Lists files in a cached repository with optional glob filtering.
 */
async function createListFilesTool(_token) {
    return {
        name: "list_files",
        description: "List files in a cloned repository",
        schema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z
                .string()
                .optional()
                .default("main")
                .describe("Branch name (default: main)"),
            path: zod_1.z
                .string()
                .optional()
                .describe("Subdirectory path to list from"),
            filter: zod_1.z
                .string()
                .optional()
                .describe("Glob pattern to filter files (e.g. '*.ts')"),
            max_depth: zod_1.z
                .number()
                .optional()
                .describe("Maximum directory depth to traverse"),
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
            const walkRoot = params.path
                ? path.join(localPath, params.path)
                : localPath;
            let nodes = await fs_service_1.fsService.walkDirectory(walkRoot, params.max_depth);
            // Apply glob filter if provided
            if (params.filter) {
                nodes = nodes.filter((node) => node.isDirectory || (0, minimatch_1.minimatch)(node.path, params.filter, { matchBase: true }));
            }
            // Build tree-like text output
            const lines = nodes.map((node) => {
                const prefix = node.isDirectory ? "[dir]  " : "[file] ";
                const sizeStr = node.size != null ? ` (${node.size} bytes)` : "";
                return `${prefix}${node.path}${sizeStr}`;
            });
            return {
                content: [
                    {
                        type: "text",
                        text: lines.length > 0 ? lines.join("\n") : "No files found.",
                    },
                ],
            };
        },
    };
}
//# sourceMappingURL=list-files.js.map