/**
 * Singleton cache service that manages cloned repository paths.
 *
 * Key format: "{owner}/{repo}/{branch}"
 * Cache path: /tmp/{owner}-{repo}-{branch}
 *
 * Features:
 * - 2-hour TTL with automatic cleanup via setTimeout
 * - Clone locks to prevent concurrent clones of the same repo
 */
declare class CacheService {
    private registry;
    private locks;
    private lockResolvers;
    /**
     * Get cached local path for a repo, or undefined if not cached / expired.
     */
    get(repoId: string): string | undefined;
    /**
     * Register a cloned repo in the cache with automatic TTL cleanup.
     */
    set(repoId: string, localPath: string): void;
    /**
     * Acquire a lock for a given repoId. If a clone is already in progress,
     * the returned promise resolves when the existing clone finishes.
     * Returns true if the caller should proceed with cloning, false if
     * another caller is already cloning (wait for the lock to resolve).
     */
    acquireLock(repoId: string): Promise<boolean>;
    /**
     * Release the clone lock for a given repoId.
     */
    releaseLock(repoId: string): void;
    /**
     * Build the local cache path for a given repoId.
     */
    static buildCachePath(owner: string, repo: string, branch: string): string;
    /**
     * Build the repoId key from components.
     */
    static buildRepoId(owner: string, repo: string, branch: string): string;
    /**
     * Evict an entry from the cache and clean up the local directory.
     */
    private evict;
}
export declare const cacheService: CacheService;
export { CacheService };
//# sourceMappingURL=cache.service.d.ts.map