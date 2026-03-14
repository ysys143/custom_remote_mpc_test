/**
 * Shallow clone service using simple-git.
 * Clones repositories with --depth 1 for fast analysis.
 */
declare class GitService {
    /**
     * Shallow-clone a GitHub repository to /tmp/{owner}-{repo}-{branch}.
     * The token is embedded in the clone URL and stripped from any error messages.
     */
    clone(token: string, owner: string, repo: string, branch: string): Promise<string>;
}
export declare const gitService: GitService;
export {};
//# sourceMappingURL=git.service.d.ts.map