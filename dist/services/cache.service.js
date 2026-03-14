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
exports.CacheService = exports.cacheService = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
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
    registry = new Map();
    locks = new Map();
    lockResolvers = new Map();
    /**
     * Get cached local path for a repo, or undefined if not cached / expired.
     */
    get(repoId) {
        const entry = this.registry.get(repoId);
        if (!entry) {
            return undefined;
        }
        return entry.localPath;
    }
    /**
     * Register a cloned repo in the cache with automatic TTL cleanup.
     */
    set(repoId, localPath) {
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
    async acquireLock(repoId) {
        const existingLock = this.locks.get(repoId);
        if (existingLock) {
            // Another clone is in progress; wait for it
            await existingLock;
            return false;
        }
        // Create a new lock
        let resolver;
        const lockPromise = new Promise((resolve) => {
            resolver = resolve;
        });
        this.locks.set(repoId, lockPromise);
        this.lockResolvers.set(repoId, resolver);
        return true;
    }
    /**
     * Release the clone lock for a given repoId.
     */
    releaseLock(repoId) {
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
    static buildCachePath(owner, repo, branch) {
        return path.join("/tmp", `${owner}-${repo}-${branch}`);
    }
    /**
     * Build the repoId key from components.
     */
    static buildRepoId(owner, repo, branch) {
        return `${owner}/${repo}/${branch}`;
    }
    /**
     * Evict an entry from the cache and clean up the local directory.
     */
    evict(repoId) {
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
        }
        catch {
            // Ignore cleanup errors
        }
    }
}
exports.CacheService = CacheService;
exports.cacheService = new CacheService();
//# sourceMappingURL=cache.service.js.map