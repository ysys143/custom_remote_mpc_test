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
exports.fsService = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * File system helpers for walking directories, counting files,
 * calculating sizes, and detecting languages.
 */
class FsService {
    /**
     * Recursively walk a directory up to maxDepth levels.
     * Returns a flat list of FileNode entries.
     */
    async walkDirectory(rootPath, maxDepth = Infinity) {
        const results = [];
        this.walkSync(rootPath, rootPath, 0, maxDepth, results);
        return results;
    }
    walkSync(rootPath, currentPath, depth, maxDepth, results) {
        if (depth > maxDepth) {
            return;
        }
        let entries;
        try {
            entries = fs.readdirSync(currentPath, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            // Skip hidden directories and node_modules
            if (entry.name.startsWith(".") || entry.name === "node_modules") {
                continue;
            }
            const fullPath = path.join(currentPath, entry.name);
            const relativePath = path.relative(rootPath, fullPath);
            if (entry.isDirectory()) {
                results.push({
                    name: entry.name,
                    path: relativePath,
                    isDirectory: true,
                });
                this.walkSync(rootPath, fullPath, depth + 1, maxDepth, results);
            }
            else {
                let size;
                try {
                    const stat = fs.statSync(fullPath);
                    size = stat.size;
                }
                catch {
                    // skip unreadable files
                }
                results.push({
                    name: entry.name,
                    path: relativePath,
                    isDirectory: false,
                    size,
                });
            }
        }
    }
    /**
     * Count total number of files (non-directory) under rootPath.
     */
    async countFiles(rootPath) {
        const nodes = await this.walkDirectory(rootPath);
        return nodes.filter((n) => !n.isDirectory).length;
    }
    /**
     * Calculate total size of all files under rootPath in bytes.
     */
    async calculateDirSize(rootPath) {
        const nodes = await this.walkDirectory(rootPath);
        return nodes.reduce((sum, n) => sum + (n.size ?? 0), 0);
    }
    /**
     * Detect programming languages by looking for common package/config files.
     */
    async detectLanguages(rootPath) {
        const languageMarkers = {
            "package.json": "JavaScript/TypeScript",
            "tsconfig.json": "TypeScript",
            "requirements.txt": "Python",
            "setup.py": "Python",
            "pyproject.toml": "Python",
            "go.mod": "Go",
            "Cargo.toml": "Rust",
            "pom.xml": "Java",
            "build.gradle": "Java",
            "Gemfile": "Ruby",
            "composer.json": "PHP",
            "mix.exs": "Elixir",
            "CMakeLists.txt": "C/C++",
            "Makefile": "C/C++",
            "*.csproj": "C#",
            "Package.swift": "Swift",
            "Podfile": "Swift/Objective-C",
        };
        const detected = new Set();
        for (const [file, language] of Object.entries(languageMarkers)) {
            const filePath = path.join(rootPath, file);
            if (fs.existsSync(filePath)) {
                detected.add(language);
            }
        }
        return Array.from(detected);
    }
}
exports.fsService = new FsService();
//# sourceMappingURL=fs.service.js.map