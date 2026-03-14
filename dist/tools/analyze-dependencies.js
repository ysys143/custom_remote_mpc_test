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
exports.createAnalyzeDependenciesTool = createAnalyzeDependenciesTool;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const zod_1 = require("zod");
const cache_service_1 = require("../services/cache.service");
const analyzeDependenciesSchema = zod_1.z.object({
    owner: zod_1.z.string().describe("Repository owner"),
    repo: zod_1.z.string().describe("Repository name"),
    branch: zod_1.z
        .string()
        .optional()
        .default("main")
        .describe("Branch name (default: main)"),
});
async function createAnalyzeDependenciesTool(_token) {
    return {
        name: "analyze_dependencies",
        description: "Analyze dependencies from package manifests in a cached repository",
        schema: analyzeDependenciesSchema,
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
            const dependencies = {};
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
            }
            catch {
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
            }
            catch {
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
            }
            catch {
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
            }
            catch {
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
            }
            catch {
                // Skip read errors
            }
            return {
                content: [
                    {
                        type: "text",
                        text: `Dependencies found:\n${JSON.stringify(dependencies, null, 2)}`,
                    },
                ],
            };
        },
    };
}
//# sourceMappingURL=analyze-dependencies.js.map