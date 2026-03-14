import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";

const analyzeDependenciesSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z
    .string()
    .optional()
    .default("main")
    .describe("Branch name (default: main)"),
});

export async function createAnalyzeDependenciesTool(_token: string) {
  return {
    name: "analyze_dependencies",
    description: "Analyze dependencies from package manifests in a cached repository",
    schema: analyzeDependenciesSchema,
    handler: async (params: z.infer<typeof analyzeDependenciesSchema>) => {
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

      const dependencies: Record<string, any> = {};

      // Check package.json (Node.js/TypeScript)
      try {
        const pkgPath = path.join(localPath, "package.json");
        if (fs.existsSync(pkgPath)) {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
          dependencies["npm"] = {
            ...pkg.dependencies,
            ...pkg.devDependencies,
          };
        }
      } catch {
        // Skip parse errors
      }

      // Check requirements.txt (Python)
      try {
        const reqPath = path.join(localPath, "requirements.txt");
        if (fs.existsSync(reqPath)) {
          const content = fs.readFileSync(reqPath, "utf8");
          dependencies["pip"] = content
            .split("\n")
            .filter((l) => l.trim() && !l.startsWith("#"));
        }
      } catch {
        // Skip read errors
      }

      // Check go.mod (Go)
      try {
        const goPath = path.join(localPath, "go.mod");
        if (fs.existsSync(goPath)) {
          const content = fs.readFileSync(goPath, "utf8");
          dependencies["go"] = content
            .split("\n")
            .filter((l) => l.includes("require"));
        }
      } catch {
        // Skip read errors
      }

      // Check Cargo.toml (Rust)
      try {
        const cargoPath = path.join(localPath, "Cargo.toml");
        if (fs.existsSync(cargoPath)) {
          const content = fs.readFileSync(cargoPath, "utf8");
          dependencies["cargo"] = content
            .split("\n")
            .filter((l) => l.includes("="));
        }
      } catch {
        // Skip read errors
      }

      // Check pom.xml (Java)
      try {
        const pomPath = path.join(localPath, "pom.xml");
        if (fs.existsSync(pomPath)) {
          const content = fs.readFileSync(pomPath, "utf8");
          dependencies["maven"] =
            content.match(/<artifactId>([^<]+)<\/artifactId>/g) || [];
        }
      } catch {
        // Skip read errors
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `Dependencies found:\n${JSON.stringify(dependencies, null, 2)}`,
          },
        ],
      };
    },
  };
}
