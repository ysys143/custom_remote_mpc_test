import * as path from "path";
import { z } from "zod";
import { minimatch } from "minimatch";
import { cacheService, CacheService } from "../services/cache.service";
import { fsService, FileNode } from "../services/fs.service";

/**
 * Creates the list_files MCP tool definition.
 * Lists files in a cached repository with optional glob filtering.
 */
export async function createListFilesTool(_token: string) {
  return {
    name: "list_files",
    description: "List files in a cloned repository",
    schema: {
      owner: z.string().describe("Repository owner"),
      repo: z.string().describe("Repository name"),
      branch: z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
      path: z
        .string()
        .optional()
        .describe("Subdirectory path to list from"),
      filter: z
        .string()
        .optional()
        .describe("Glob pattern to filter files (e.g. '*.ts')"),
      max_depth: z
        .number()
        .optional()
        .describe("Maximum directory depth to traverse"),
    },
    handler: async (params: {
      owner: string;
      repo: string;
      branch?: string;
      path?: string;
      filter?: string;
      max_depth?: number;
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

      const walkRoot = params.path
        ? path.join(localPath, params.path)
        : localPath;

      let nodes: FileNode[] = await fsService.walkDirectory(
        walkRoot,
        params.max_depth
      );

      // Apply glob filter if provided
      if (params.filter) {
        nodes = nodes.filter(
          (node) =>
            node.isDirectory || minimatch(node.path, params.filter!, { matchBase: true })
        );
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
            type: "text" as const,
            text: lines.length > 0 ? lines.join("\n") : "No files found.",
          },
        ],
      };
    },
  };
}
