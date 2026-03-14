import * as fs from "fs";
import * as path from "path";

interface CacheEntry {
  repoId: string;
  localPath: string;
  createdAt: number;
  timer: ReturnType<typeof setTimeout>;
}

const TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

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
class CacheService {
  private registry: Map<string, CacheEntry> = new Map();
  private locks: Map<string, Promise<void>> = new Map();
  private lockResolvers: Map<string, () => void> = new Map();

  /**
   * Get cached local path for a repo, or undefined if not cached / expired.
   */
  get(repoId: string): string | undefined {
    const entry = this.registry.get(repoId);
    if (!entry) {
      return undefined;
    }
    return entry.localPath;
  }

  /**
   * Register a cloned repo in the cache with automatic TTL cleanup.
   */
  set(repoId: string, localPath: string): void {
    // Clear existing entry if present
    const existing = this.registry.get(repoId);
    if (existing) {
      clearTimeout(existing.timer);
    }

    const timer = setTimeout(() => {
      this.evict(repoId);
    }, TTL_MS);

    // Prevent the timer from keeping the process alive
    if (timer.unref) {
      timer.unref();
    }

    this.registry.set(repoId, {
      repoId,
      localPath,
      createdAt: Date.now(),
      timer,
    });
  }

  /**
   * Acquire a lock for a given repoId. If a clone is already in progress,
   * the returned promise resolves when the existing clone finishes.
   * Returns true if the caller should proceed with cloning, false if
   * another caller is already cloning (wait for the lock to resolve).
   */
  async acquireLock(repoId: string): Promise<boolean> {
    const existingLock = this.locks.get(repoId);
    if (existingLock) {
      // Another clone is in progress; wait for it
      await existingLock;
      return false;
    }

    // Create a new lock
    let resolver: () => void;
    const lockPromise = new Promise<void>((resolve) => {
      resolver = resolve;
    });
    this.locks.set(repoId, lockPromise);
    this.lockResolvers.set(repoId, resolver!);
    return true;
  }

  /**
   * Release the clone lock for a given repoId.
   */
  releaseLock(repoId: string): void {
    const resolver = this.lockResolvers.get(repoId);
    if (resolver) {
      resolver();
    }
    this.locks.delete(repoId);
    this.lockResolvers.delete(repoId);
  }

  /**
   * Build the local cache path for a given repoId.
   */
  static buildCachePath(owner: string, repo: string, branch: string): string {
    return path.join("/tmp", `${owner}-${repo}-${branch}`);
  }

  /**
   * Build the repoId key from components.
   */
  static buildRepoId(owner: string, repo: string, branch: string): string {
    return `${owner}/${repo}/${branch}`;
  }

  /**
   * Evict an entry from the cache and clean up the local directory.
   */
  private evict(repoId: string): void {
    const entry = this.registry.get(repoId);
    if (!entry) {
      return;
    }

    clearTimeout(entry.timer);
    this.registry.delete(repoId);

    // Best-effort removal of cached directory
    try {
      if (fs.existsSync(entry.localPath)) {
        fs.rmSync(entry.localPath, { recursive: true, force: true });
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

export const cacheService = new CacheService();
export { CacheService };
