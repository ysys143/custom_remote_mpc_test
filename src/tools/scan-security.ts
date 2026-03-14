import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { cacheService, CacheService } from "../services/cache.service";
import { fsService } from "../services/fs.service";

const scanSecuritySchema = z.object({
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
    .describe("Optional specific file path to scan"),
});

const SECURITY_PATTERNS = [
  { name: "AWS Access Key", pattern: /AKIA[0-9A-Z]{16}/ },
  { name: "AWS Secret Key", pattern: /aws_secret_access_key\s*=\s*[A-Za-z0-9/+=]{40}/ },
  { name: "GitHub Token", pattern: /gh[pousr]_[A-Za-z0-9_]{36,255}/ },
  { name: "Private Key", pattern: /-----BEGIN (?:RSA|DSA|EC) PRIVATE KEY-----/ },
  { name: "API Key (Generic)", pattern: /api[_-]?key\s*[:=]\s*[A-Za-z0-9\-_]{20,}/ },
  { name: "Password", pattern: /password\s*[:=]\s*[^\s]{8,}/ },
  { name: "Database URL", pattern: /(?:postgres|mysql|mongodb):\/\/[^\s]+/ },
  { name: "Slack Token", pattern: /xox[baprs]-[0-9]{10,13}-[0-9]{10,13}[a-zA-Z0-9-]*/ },
  { name: "Stripe Key", pattern: /sk_(?:live|test)_[0-9a-zA-Z]{20,}/ },
  { name: "OAuth Token", pattern: /oauth[_-]?token\s*[:=]\s*[A-Za-z0-9\-_.~+/%]{20,}/ },
  { name: "SSH Key", pattern: /ssh-rsa AAAA[0-9A-Za-z+/]{100,}/ },
  { name: "Bearer Token", pattern: /bearer\s+[A-Za-z0-9\-._~+/%]+/i },
];

export async function createScanSecurityTool(_token: string) {
  return {
    name: "scan_security",
    description: "Scan a cached repository for potential sensitive data patterns",
    schema: scanSecuritySchema,
    handler: async (params: z.infer<typeof scanSecuritySchema>) => {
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

      const findings: Array<{
        file: string;
        line: number;
        pattern: string;
        match: string;
      }> = [];
      const ignoreDirs = [
        ".git",
        "node_modules",
        ".venv",
        "dist",
        "build",
        ".next",
      ];

      try {
        const files = await fsService.walkDirectory(localPath);

        for (const file of files) {
          if (file.isDirectory) continue;
          if (ignoreDirs.some((dir) => file.path.includes(dir))) continue;

          try {
            const content = fs.readFileSync(
              path.join(localPath, file.path),
              "utf8"
            );
            const lines = content.split("\n");

            lines.forEach((line, lineNum) => {
              SECURITY_PATTERNS.forEach(({ name, pattern }) => {
                const match = line.match(pattern);
                if (match) {
                  findings.push({
                    file: file.path,
                    line: lineNum + 1,
                    pattern: name,
                    match: match[0].substring(0, 50), // Truncate for safety
                  });
                }
              });
            });
          } catch {
            // Skip unreadable files
          }
        }

        if (findings.length === 0) {
          return {
            content: [
              {
                type: "text" as const,
                text: `No sensitive data patterns detected in ${params.owner}/${params.repo}`,
              },
            ],
          };
        }

        return {
          content: [
            {
              type: "text" as const,
              text: `WARNING: Found ${findings.length} potential security issues:\n${findings.map((f) => `${f.file}:${f.line} - ${f.pattern}: ${f.match}`).join("\n")}`,
            },
          ],
        };
      } catch (err: any) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Scan failed: ${err.message}`,
            },
          ],
          isError: true,
        };
      }
    },
  };
}
