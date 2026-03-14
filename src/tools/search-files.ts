import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";
import { fsService } from "../services/fs.service";

const searchFilesSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z
    .string()
    .optional()
    .default("main")
    .describe("Branch name (default: main)"),
  pattern: z.string().describe("Regex pattern or glob to search"),
  type: z
    .enum(["filename", "content"])
    .optional()
    .default("filename")
    .describe("Search type: filename or content"),
});

export async function createSearchFilesTool(_token: string) {
  return {
    name: "search_files",
    description: "Search files by name or content in a cached repository",
    schema: searchFilesSchema,
    handler: async (params: z.infer<typeof searchFilesSchema>) => {
      const branch = params.branch || "main";
      const repoId = CacheService.buildRepoId(params.owner, params.repo, branch);
      const localPath = cacheService.get(repoId);

      if (!localPath) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Repository not cached. Call fetch_repo first with owner="${params.owner}", repo="${params.repo}", branch="${branch}"`,
            },
          ],
          isError: true,
        };
      }

      try {
        const regex = new RegExp(params.pattern);
        const results: Array<{ file: string; matches: string[] }> = [];

        if (params.type === "filename") {
          const files = await fsService.walkDirectory(localPath);
          for (const file of files) {
            if (!file.isDirectory && regex.test(file.name)) {
              results.push({ file: file.path, matches: [file.name] });
            }
          }
        } else {
          const files = await fsService.walkDirectory(localPath);
          const ignoreDirs = [".git", "node_modules", ".venv", "dist"];
          for (const file of files) {
            if (
              !file.isDirectory &&
              !ignoreDirs.some((dir) => file.path.includes(dir))
            ) {
              try {
                const content = fs.readFileSync(
                  path.join(localPath, file.path),
                  "utf8"
                );
                const matches = content.match(regex);
                if (matches) {
                  results.push({ file: file.path, matches: Array.from(matches) });
                }
              } catch {
                // Skip unreadable files
              }
            }
          }
        }

        return {
          content: [
            {
              type: "text" as const,
              text:
                results.length > 0
                  ? `Found ${results.length} matches for "${params.pattern}":\n${results.map((r) => `${r.file}: ${r.matches.join(", ")}`).join("\n")}`
                  : `No matches found for "${params.pattern}".`,
            },
          ],
        };
      } catch (err: any) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Search failed: ${err.message}`,
            },
          ],
          isError: true,
        };
      }
    },
  };
}
