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
exports.gitService = void 0;
const path = __importStar(require("path"));
/**
 * Shallow clone service using simple-git.
 * Clones repositories with --depth 1 for fast analysis.
 */
class GitService {
    /**
     * Shallow-clone a GitHub repository to /tmp/{owner}-{repo}-{branch}.
     * The token is embedded in the clone URL and stripped from any error messages.
     */
    async clone(token, owner, repo, branch) {
        const { simpleGit } = await Promise.resolve().then(() => __importStar(require("simple-git")));
        const git = simpleGit();
        const url = `https://${token}@github.com/${owner}/${repo}.git`;
        const destination = path.join("/tmp", `${owner}-${repo}-${branch}`);
        try {
            await git.clone(url, destination, [
                "--depth",
                "1",
                "--single-branch",
                "--branch",
                branch,
            ]);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            // Never leak the token in error output
            const sanitized = message.replace(new RegExp(token, "g"), "***");
            throw new Error(`Failed to clone ${owner}/${repo}@${branch}: ${sanitized}`);
        }
        return destination;
    }
}
exports.gitService = new GitService();
//# sourceMappingURL=git.service.js.map