import * as path from "path";

/**
 * Shallow clone service using simple-git.
 * Clones repositories with --depth 1 for fast analysis.
 */
class GitService {
  /**
   * Shallow-clone a GitHub repository to /tmp/{owner}-{repo}-{branch}.
   * The token is embedded in the clone URL and stripped from any error messages.
   */
  async clone(
    token: string,
    owner: string,
    repo: string,
    branch: string
  ): Promise<string> {
    const { simpleGit } = await import("simple-git");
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
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : String(err);
      // Never leak the token in error output
      const sanitized = message.replace(new RegExp(token, "g"), "***");
      throw new Error(`Failed to clone ${owner}/${repo}@${branch}: ${sanitized}`);
    }

    return destination;
  }
}

export const gitService = new GitService();
