import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// Pre-define schemas as z.object() instances to avoid deep type instantiation
// when passing raw shapes to registerTool's generic type inference.

const cloneRepoSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name (default: main)"),
});

const listFilesSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  path: z.string().optional().describe("Subdirectory path"),
});

const readFileSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  filePath: z.string().describe("Path to file within the repository"),
});

const searchCodeSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  query: z.string().describe("Search query or regex pattern"),
});

const getFileSummarySchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  filePath: z.string().describe("Path to file within the repository"),
});

const getRepoStructureSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  maxDepth: z.number().optional().describe("Maximum directory depth"),
});

const getCommitHistorySchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  branch: z.string().optional().describe("Branch name"),
  filePath: z.string().optional().describe("File path to get history for"),
  limit: z.number().optional().describe("Max number of commits to return"),
});

const getDiffSchema = z.object({
  owner: z.string().describe("Repository owner"),
  repo: z.string().describe("Repository name"),
  base: z.string().describe("Base commit or branch"),
  head: z.string().describe("Head commit or branch"),
});

/**
 * Factory function that creates an MCP server instance with the GitHub token
 * captured in closure scope. All 8 tools are registered as stubs for now.
 */
export function createMcpServer(token: string): McpServer {
  const server = new McpServer({
    name: "github-analyzer",
    version: "1.0.0",
  });

  // Tool 1: clone_repository
  server.registerTool(
    "clone_repository",
    {
      description: "Clone a GitHub repository for analysis",
      inputSchema: cloneRepoSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: clone_repository for ${params.owner}/${params.repo}` }],
      };
    }
  );

  // Tool 2: list_files
  server.registerTool(
    "list_files",
    {
      description: "List files in a cloned repository",
      inputSchema: listFilesSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: list_files for ${params.owner}/${params.repo}` }],
      };
    }
  );

  // Tool 3: read_file
  server.registerTool(
    "read_file",
    {
      description: "Read contents of a file in the repository",
      inputSchema: readFileSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: read_file ${params.filePath}` }],
      };
    }
  );

  // Tool 4: search_code
  server.registerTool(
    "search_code",
    {
      description: "Search for patterns in the repository code",
      inputSchema: searchCodeSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: search_code for "${params.query}"` }],
      };
    }
  );

  // Tool 5: get_file_summary
  server.registerTool(
    "get_file_summary",
    {
      description: "Get a structural summary of a source file using tree-sitter",
      inputSchema: getFileSummarySchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: get_file_summary for ${params.filePath}` }],
      };
    }
  );

  // Tool 6: get_repo_structure
  server.registerTool(
    "get_repo_structure",
    {
      description: "Get the directory tree structure of the repository",
      inputSchema: getRepoStructureSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: get_repo_structure for ${params.owner}/${params.repo}` }],
      };
    }
  );

  // Tool 7: get_commit_history
  server.registerTool(
    "get_commit_history",
    {
      description: "Get commit history for the repository or a specific file",
      inputSchema: getCommitHistorySchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: get_commit_history for ${params.owner}/${params.repo}` }],
      };
    }
  );

  // Tool 8: get_diff
  server.registerTool(
    "get_diff",
    {
      description: "Get diff between two commits or branches",
      inputSchema: getDiffSchema,
    },
    async (params) => {
      return {
        content: [{ type: "text" as const, text: `Stub: get_diff ${params.base}..${params.head}` }],
      };
    }
  );

  // Suppress unused variable warning for token (used by callers for auth)
  void token;

  return server;
}
