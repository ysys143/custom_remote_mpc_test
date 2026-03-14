import { Request, Response, NextFunction } from "express";

export interface AuthenticatedRequest extends Request {
  token?: string;
}

/**
 * Middleware that extracts and validates a Bearer token from the Authorization header.
 * Attaches the token to the request object for downstream use.
 * Returns 401 for missing or invalid tokens.
 */
export function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({ error: "Missing Authorization header" });
    return;
  }

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer") {
    res.status(401).json({ error: "Invalid Authorization format. Expected: Bearer <token>" });
    return;
  }

  const token = parts[1];

  if (!token || token.trim().length === 0) {
    res.status(401).json({ error: "Empty token" });
    return;
  }

  req.token = token;
  next();
}
