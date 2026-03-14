import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";
import { fsService } from "../services/fs.service";
import { treeService, TreeSitterSymbol } from "../services/tree-sitter.service";

const analyzeStructureSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z
    .string()
    .optional()
    .default("main")
    .describe("Branch name (default: main)"),
  filepath: z
    .string()
    .optional()
    .describe("Specific file path to analyze (omit for whole repo)"),
});

const SUPPORTED_EXTENSIONS = /\.(js|jsx|ts|tsx|py|go|rs|sh|bash)$/;

/**
 * Fallback regex patterns for shell scripts and unsupported languages.
 */
function regexFallback(code: string, language: string): TreeSitterSymbol[] {
  const symbols: TreeSitterSymbol[] = [];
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

export async function createAnalyzeStructureTool(_token: string) {
  return {
    name: "analyze_structure",
    description:
      "Analyze code structure using AST parsing (tree-sitter) with regex fallback",
    schema: analyzeStructureSchema,
    handler: async (params: z.infer<typeof analyzeStructureSchema>) => {
      const branch = params.branch || "main";
      const repoId = CacheService.buildRepoId(params.owner, params.repo, branch);
      const localPath = cacheService.get(repoId);

      if (!localPath) {
        return {
          content: [
            {
              type: "text" as const,
              text: "Repository not cached. Call fetch_repo first.",
            },
          ],
          isError: true,
        };
      }

      try {
        let filesToAnalyze: string[] = [];

        if (params.filepath) {
          // Single file
          const fullPath = path.join(localPath, params.filepath);
          if (!fs.existsSync(fullPath)) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `File not found: ${params.filepath}`,
                },
              ],
              isError: true,
            };
          }
          filesToAnalyze = [params.filepath];
        } else {
          // All source files
          const allFiles = await fsService.walkDirectory(localPath);
          filesToAnalyze = allFiles
            .filter((f) => !f.isDirectory && SUPPORTED_EXTENSIONS.test(f.path))
            .map((f) => f.path);
        }

        const allSymbols: Record<string, any> = {};

        for (const filepath of filesToAnalyze) {
          try {
            const fullPath = path.join(localPath, filepath);
            const code = fs.readFileSync(fullPath, "utf8");
            const ext = path.extname(filepath).slice(1);

            let symbols = treeService.parseFile(code, ext);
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
          } catch {
            // Skip files that cannot be read or parsed
          }
        }

        return {
          content: [
            {
              type: "text" as const,
              text: `Code structure analysis:\n${JSON.stringify(allSymbols, null, 2)}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Analysis failed: ${err.message}`,
            },
          ],
          isError: true,
        };
      }
    },
  };
}
