import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";
import { fsService } from "../services/fs.service";

/**
 * Creates the get_repo_info MCP tool definition.
 * Returns metadata about a cached repository: file count, size, languages.
 */
export async function createGetRepoInfoTool(_token: string) {
  return {
    name: "get_repo_info",
    description: "Get metadata about a cached repository",
    schema: {
      owner: z.string().describe("Repository owner"),
      repo: z.string().describe("Repository name"),
      branch: z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
    },
    handler: async (params: {
      owner: string;
      repo: string;
      branch?: string;
    }) => {
      const branch = params.branch || "main";
      const repoId = CacheService.buildRepoId(params.owner, params.repo, branch);
      const localPath = cacheService.get(repoId);

      if (!localPath) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Repository not cached. Please call clone_repository first.",
            },
          ],
          isError: true,
        };
      }

      const [fileCount, totalSize, languages] = await Promise.all([
        fsService.countFiles(localPath),
        fsService.calculateDirSize(localPath),
        fsService.detectLanguages(localPath),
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
            type: "text" as const,
            text: JSON.stringify(info, null, 2),
          },
        ],
      };
    },
  };
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(1)} ${units[i]}`;
}
