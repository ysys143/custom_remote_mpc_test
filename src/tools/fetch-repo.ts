import { z } from "zod";
import { gitService } from "../services/git.service";
import { cacheService, CacheService } from "../services/cache.service";

/**
 * Creates the clone_repository MCP tool definition.
 * Orchestrates git clone + cache to avoid redundant clones.
 */
export async function createFetchRepoTool(token: string) {
  return {
    name: "clone_repository",
    description: "Clone a GitHub repository for analysis",
    schema: {
      owner: z.string().describe("Repository owner"),
      repo: z.string().describe("Repository name"),
      branch: z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
    },
    handler: async (params: { owner: string; repo: string; branch?: string }) => {
      const branch = params.branch || "main";
      const repoId = CacheService.buildRepoId(params.owner, params.repo, branch);

      // Check cache first
      let cachedPath = cacheService.get(repoId);
      if (cachedPath) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Repository already cached at ${cachedPath}`,
            },
          ],
        };
      }

      // Try to acquire clone lock
      const shouldClone = await cacheService.acquireLock(repoId);
      try {
        if (!shouldClone) {
          // Another clone finished while we waited
          cachedPath = cacheService.get(repoId);
          if (cachedPath) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `Repository cached at ${cachedPath}`,
                },
              ],
            };
          }
        }

        // Perform shallow clone
        const localPath = CacheService.buildCachePath(
          params.owner,
          params.repo,
          branch
        );
        await gitService.clone(token, params.owner, params.repo, branch);
        cacheService.set(repoId, localPath);

        return {
          content: [
            {
              type: "text" as const,
              text: `Repository cloned to ${localPath}`,
            },
          ],
        };
      } finally {
        cacheService.releaseLock(repoId);
      }
    },
  };
}
