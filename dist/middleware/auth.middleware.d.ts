import { Request, Response, NextFunction } from "express";
export interface AuthenticatedRequest extends Request {
    token?: string;
}
/**
 * Middleware that extracts and validates a Bearer token from the Authorization header.
 * Attaches the token to the request object for downstream use.
 * Returns 401 for missing or invalid tokens.
 */
export declare function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.middleware.d.ts.map