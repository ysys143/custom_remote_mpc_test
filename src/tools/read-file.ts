import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";

/**
 * Creates the read_file MCP tool definition.
 * Reads file contents from a cached repository with path traversal protection.
 */
export async function createReadFileTool(_token: string) {
  return {
    name: "read_file",
    description: "Read contents of a file in the repository",
    schema: {
      owner: z.string().describe("Repository owner"),
      repo: z.string().describe("Repository name"),
      branch: z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
      filePath: z.string().describe("Path to file within the repository"),
    },
    handler: async (params: {
      owner: string;
      repo: string;
      branch?: string;
      filePath: string;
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

      // Validate filePath doesn't escape the repository root
      const resolvedPath = path.normalize(
        path.join(localPath, params.filePath)
      );
      if (!resolvedPath.startsWith(localPath)) {
        return {
          content: [
            {
              type: "text" as const,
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
              type: "text" as const,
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
              type: "text" as const,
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
            type: "text" as const,
            text: JSON.stringify(
              {
                filePath: params.filePath,
                size: stat.size,
                encoding: "utf-8",
                extension: ext,
                contents,
              },
              null,
              2
            ),
          },
        ],
      };
    },
  };
}
