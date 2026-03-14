import * as fs from "fs";
import * as path from "path";

export interface FileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  size?: number;
}

/**
 * File system helpers for walking directories, counting files,
 * calculating sizes, and detecting languages.
 */
class FsService {
  /**
   * Recursively walk a directory up to maxDepth levels.
   * Returns a flat list of FileNode entries.
   */
  async walkDirectory(
    rootPath: string,
    maxDepth: number = Infinity
  ): Promise<FileNode[]> {
    const results: FileNode[] = [];
    this.walkSync(rootPath, rootPath, 0, maxDepth, results);
    return results;
  }

  private walkSync(
    rootPath: string,
    currentPath: string,
    depth: number,
    maxDepth: number,
    results: FileNode[]
  ): void {
    if (depth > maxDepth) {
      return;
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentPath, { withFileTypes: true });
    } catch {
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
      } else {
        let size: number | undefined;
        try {
          const stat = fs.statSync(fullPath);
          size = stat.size;
        } catch {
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
  async countFiles(rootPath: string): Promise<number> {
    const nodes = await this.walkDirectory(rootPath);
    return nodes.filter((n) => !n.isDirectory).length;
  }

  /**
   * Calculate total size of all files under rootPath in bytes.
   */
  async calculateDirSize(rootPath: string): Promise<number> {
    const nodes = await this.walkDirectory(rootPath);
    return nodes.reduce((sum, n) => sum + (n.size ?? 0), 0);
  }

  /**
   * Detect programming languages by looking for common package/config files.
   */
  async detectLanguages(rootPath: string): Promise<string[]> {
    const languageMarkers: Record<string, string> = {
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

    const detected = new Set<string>();

    for (const [file, language] of Object.entries(languageMarkers)) {
      const filePath = path.join(rootPath, file);
      if (fs.existsSync(filePath)) {
        detected.add(language);
      }
    }

    return Array.from(detected);
  }
}

export const fsService = new FsService();
