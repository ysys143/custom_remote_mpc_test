"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const sse_js_1 = require("@modelcontextprotocol/sdk/server/sse.js");
const uuid_1 = require("uuid");
const auth_middleware_1 = require("./middleware/auth.middleware");
const server_1 = require("./server");
const app = (0, express_1.default)();
exports.app = app;
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
// Session registry: maps sessionId to transport and token
const sessions = new Map();
// ---------------------------------------------------------------------------
// Health endpoint (unprotected)
// ---------------------------------------------------------------------------
app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
// ---------------------------------------------------------------------------
// SSE endpoint (protected by auth middleware)
// ---------------------------------------------------------------------------
app.get("/sse", auth_middleware_1.authMiddleware, async (req, res) => {
    const authReq = req;
    const token = authReq.token;
    const transport = new sse_js_1.SSEServerTransport("/messages", res);
    const sessionId = transport.sessionId ?? (0, uuid_1.v4)();
    sessions.set(sessionId, { transport, token });
    // Create an MCP server with the token captured in closure
    const mcpServer = (0, server_1.createMcpServer)(token);
    // Clean up on disconnect
    res.on("close", () => {
        sessions.delete(sessionId);
    });
    await mcpServer.connect(transport);
});
// ---------------------------------------------------------------------------
// Message endpoint for SSE transport
// ---------------------------------------------------------------------------
app.post("/messages", express_1.default.json(), async (req, res) => {
    const sessionId = req.query.sessionId;
    if (!sessionId) {
        res.status(400).json({ error: "Missing sessionId query parameter" });
        return;
    }
    const session = sessions.get(sessionId);
    if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
    }
    await session.transport.handlePostMessage(req, res);
});
// ---------------------------------------------------------------------------
// 404 handler
// ---------------------------------------------------------------------------
app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
});
// ---------------------------------------------------------------------------
// Global error handler
// ---------------------------------------------------------------------------
app.use((err, _req, res, _next) => {
    console.error("Unhandled error:", err);
    if (err.message?.includes("Unauthorized") || err.message?.includes("401")) {
        res.status(401).json({ error: "Unauthorized" });
        return;
    }
    res.status(500).json({ error: "Internal server error" });
});
// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
    console.log(`GitHub Analyzer MCP Server running on port ${PORT}`);
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log(`SSE:    http://localhost:${PORT}/sse`);
});
//# sourceMappingURL=index.js.map