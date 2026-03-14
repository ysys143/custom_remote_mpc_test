"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFetchRepoTool = createFetchRepoTool;
const zod_1 = require("zod");
const git_service_1 = require("../services/git.service");
const cache_service_1 = require("../services/cache.service");
/**
 * Creates the clone_repository MCP tool definition.
 * Orchestrates git clone + cache to avoid redundant clones.
 */
async function createFetchRepoTool(token) {
    return {
        name: "clone_repository",
        description: "Clone a GitHub repository for analysis",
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
            // Check cache first
            let cachedPath = cache_service_1.cacheService.get(repoId);
            if (cachedPath) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Repository already cached at ${cachedPath}`,
                        },
                    ],
                };
            }
            // Try to acquire clone lock
            const shouldClone = await cache_service_1.cacheService.acquireLock(repoId);
            try {
                if (!shouldClone) {
                    // Another clone finished while we waited
                    cachedPath = cache_service_1.cacheService.get(repoId);
                    if (cachedPath) {
                        return {
                            content: [
                                {
                                    type: "text",
                                    text: `Repository cached at ${cachedPath}`,
                                },
                            ],
                        };
                    }
                }
                // Perform shallow clone
                const localPath = cache_service_1.CacheService.buildCachePath(params.owner, params.repo, branch);
                await git_service_1.gitService.clone(token, params.owner, params.repo, branch);
                cache_service_1.cacheService.set(repoId, localPath);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Repository cloned to ${localPath}`,
                        },
                    ],
                };
            }
            finally {
                cache_service_1.cacheService.releaseLock(repoId);
            }
        },
    };
}
//# sourceMappingURL=fetch-repo.js.map