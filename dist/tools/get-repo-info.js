"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createGetRepoInfoTool = createGetRepoInfoTool;
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
const fs_service_1 = require("../services/fs.service");
/**
 * Creates the get_repo_info MCP tool definition.
 * Returns metadata about a cached repository: file count, size, languages.
 */
async function createGetRepoInfoTool(_token) {
    return {
        name: "get_repo_info",
        description: "Get metadata about a cached repository",
        schema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z
                .string()
                .optional()
                .default("main")
                .describe("Branch name (default: main)"),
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
            const [fileCount, totalSize, languages] = await Promise.all([
                fs_service_1.fsService.countFiles(localPath),
                fs_service_1.fsService.calculateDirSize(localPath),
                fs_service_1.fsService.detectLanguages(localPath),
            ]);
            const info = {
                owner: params.owner,
                repo: params.repo,
                branch,
                fileCount,
                totalSize,
                totalSizeFormatted: formatBytes(totalSize),
                languages,
            };
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(info, null, 2),
                    },
                ],
            };
        },
    };
}
function formatBytes(bytes) {
    if (bytes === 0)
        return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(1)} ${units[i]}`;
}
//# sourceMappingURL=get-repo-info.js.map