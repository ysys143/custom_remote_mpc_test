import express from "express";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { v4 as uuidv4 } from "uuid";
import { authMiddleware, AuthenticatedRequest } from "./middleware/auth.middleware";
import { createMcpServer } from "./server";

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Session registry: maps sessionId to transport and token
const sessions = new Map<
  string,
  { transport: SSEServerTransport; token: string }
>();

// ---------------------------------------------------------------------------
// Health endpoint (unprotected)
// ---------------------------------------------------------------------------
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// ---------------------------------------------------------------------------
// SSE endpoint (protected by auth middleware)
// ---------------------------------------------------------------------------
app.get("/sse", authMiddleware, async (req, res) => {
  const authReq = req as AuthenticatedRequest;
  const token = authReq.token!;

  const transport = new SSEServerTransport("/messages", res);
  const sessionId = transport.sessionId ?? uuidv4();

  sessions.set(sessionId, { transport, token });

  // Create an MCP server with the token captured in closure
  const mcpServer = createMcpServer(token);

  // Clean up on disconnect
  res.on("close", () => {
    sessions.delete(sessionId);
  });

  await mcpServer.connect(transport);
});

// ---------------------------------------------------------------------------
// Message endpoint for SSE transport
// ---------------------------------------------------------------------------
app.post("/messages", express.json(), async (req, res) => {
  const sessionId = req.query.sessionId as string;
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
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled error:", err);

    if (err.message?.includes("Unauthorized") || err.message?.includes("401")) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    res.status(500).json({ error: "Internal server error" });
  }
);

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`GitHub Analyzer MCP Server running on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`SSE:    http://localhost:${PORT}/sse`);
});

export { app };
