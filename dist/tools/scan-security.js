"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createScanSecurityTool = createScanSecurityTool;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
const fs_service_1 = require("../services/fs.service");
const scanSecuritySchema = zod_1.z.object({
    owner: zod_1.z.string().describe("Repository owner"),
    repo: zod_1.z.string().describe("Repository name"),
    branch: zod_1.z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
    filepath: zod_1.z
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
async function createScanSecurityTool(_token) {
    return {
        name: "scan_security",
        description: "Scan a cached repository for potential sensitive data patterns",
        schema: scanSecuritySchema,
        handler: async (params) => {
            const branch = params.branch || "main";
            const repoId = cache_service_1.CacheService.buildRepoId(params.owner, params.repo, branch);
            const localPath = cache_service_1.cacheService.get(repoId);
            if (!localPath) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "Repository not cached. Call fetch_repo first.",
                        },
                    ],
                    isError: true,
                };
            }
            const findings = [];
            const ignoreDirs = [
                ".git",
                "node_modules",
                ".venv",
                "dist",
                "build",
                ".next",
            ];
            try {
                const files = await fs_service_1.fsService.walkDirectory(localPath);
                for (const file of files) {
                    if (file.isDirectory)
                        continue;
                    if (ignoreDirs.some((dir) => file.path.includes(dir)))
                        continue;
                    try {
                        const content = fs.readFileSync(path.join(localPath, file.path), "utf8");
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
                    }
                    catch {
                        // Skip unreadable files
                    }
                }
                if (findings.length === 0) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: `No sensitive data patterns detected in ${params.owner}/${params.repo}`,
                            },
                        ],
                    };
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: `WARNING: Found ${findings.length} potential security issues:\n${findings.map((f) => `${f.file}:${f.line} - ${f.pattern}: ${f.match}`).join("\n")}`,
                        },
                    ],
                };
            }
            catch (err) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `Scan failed: ${err.message}`,
                        },
                    ],
                    isError: true,
                };
            }
        },
    };
}
//# sourceMappingURL=scan-security.js.map