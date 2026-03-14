"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMcpServer = createMcpServer;
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const zod_1 = require("zod");
/**
 * Factory function that creates an MCP server instance with the GitHub token
 * captured in closure scope. All 8 tools are registered as stubs for now.
 */
function createMcpServer(token) {
    const server = new mcp_js_1.McpServer({
        name: "github-analyzer",
        version: "1.0.0",
    });
    // Tool 1: clone_repository
    server.registerTool("clone_repository", {
        description: "Clone a GitHub repository for analysis",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name (default: main)"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: clone_repository for ${params.owner}/${params.repo}` }],
        };
    });
    // Tool 2: list_files
    server.registerTool("list_files", {
        description: "List files in a cloned repository",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            path: zod_1.z.string().optional().describe("Subdirectory path"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: list_files for ${params.owner}/${params.repo}` }],
        };
    });
    // Tool 3: read_file
    server.registerTool("read_file", {
        description: "Read contents of a file in the repository",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            filePath: zod_1.z.string().describe("Path to file within the repository"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: read_file ${params.filePath}` }],
        };
    });
    // Tool 4: search_code
    server.registerTool("search_code", {
        description: "Search for patterns in the repository code",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            query: zod_1.z.string().describe("Search query or regex pattern"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: search_code for "${params.query}"` }],
        };
    });
    // Tool 5: get_file_summary
    server.registerTool("get_file_summary", {
        description: "Get a structural summary of a source file using tree-sitter",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            filePath: zod_1.z.string().describe("Path to file within the repository"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: get_file_summary for ${params.filePath}` }],
        };
    });
    // Tool 6: get_repo_structure
    server.registerTool("get_repo_structure", {
        description: "Get the directory tree structure of the repository",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            maxDepth: zod_1.z.number().optional().describe("Maximum directory depth"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: get_repo_structure for ${params.owner}/${params.repo}` }],
        };
    });
    // Tool 7: get_commit_history
    server.registerTool("get_commit_history", {
        description: "Get commit history for the repository or a specific file",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            branch: zod_1.z.string().optional().describe("Branch name"),
            filePath: zod_1.z.string().optional().describe("File path to get history for"),
            limit: zod_1.z.number().optional().describe("Max number of commits to return"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: get_commit_history for ${params.owner}/${params.repo}` }],
        };
    });
    // Tool 8: get_diff
    server.registerTool("get_diff", {
        description: "Get diff between two commits or branches",
        inputSchema: {
            owner: zod_1.z.string().describe("Repository owner"),
            repo: zod_1.z.string().describe("Repository name"),
            base: zod_1.z.string().describe("Base commit or branch"),
            head: zod_1.z.string().describe("Head commit or branch"),
        },
    }, async (params) => {
        return {
            content: [{ type: "text", text: `Stub: get_diff ${params.base}..${params.head}` }],
        };
    });
    // Suppress unused variable warning for token (used by callers for auth)
    void token;
    return server;
}
//# sourceMappingURL=server.js.map