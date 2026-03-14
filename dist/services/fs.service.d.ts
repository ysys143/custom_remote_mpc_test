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
declare class FsService {
    /**
     * Recursively walk a directory up to maxDepth levels.
     * Returns a flat list of FileNode entries.
     */
    walkDirectory(rootPath: string, maxDepth?: number): Promise<FileNode[]>;
    private walkSync;
    /**
     * Count total number of files (non-directory) under rootPath.
     */
    countFiles(rootPath: string): Promise<number>;
    /**
     * Calculate total size of all files under rootPath in bytes.
     */
    calculateDirSize(rootPath: string): Promise<number>;
    /**
     * Detect programming languages by looking for common package/config files.
     */
    detectLanguages(rootPath: string): Promise<string[]>;
}
export declare const fsService: FsService;
export {};
//# sourceMappingURL=fs.service.d.ts.map