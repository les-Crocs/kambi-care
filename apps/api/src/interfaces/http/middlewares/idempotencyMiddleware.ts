import { Request, Response, NextFunction } from "express";

interface CachedResponse {
  statusCode: number;
  body: any;
  contentType?: string;
  createdAt: number;
}

const idempotencyCache = new Map<string, CachedResponse>();
const inFlightKeys = new Set<string>();

// 24 hour TTL for idempotency keys
const TTL_MS = 24 * 60 * 60 * 1000;

export function idempotencyMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Only apply to state-modifying HTTP methods
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }

  const rawKey = req.headers["idempotency-key"] || req.headers["x-idempotency-key"];
  if (!rawKey) {
    return next();
  }

  const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  if (!key || typeof key !== "string" || key.trim().length === 0) {
    return next();
  }

  // Check if response is already cached
  const cached = idempotencyCache.get(key);
  if (cached) {
    // Check expiration
    if (Date.now() - cached.createdAt < TTL_MS) {
      res.setHeader("X-Idempotency-Replay", "true");
      if (cached.contentType) {
        res.setHeader("Content-Type", cached.contentType);
      }
      res.status(cached.statusCode).send(cached.body);
      return;
    } else {
      idempotencyCache.delete(key);
    }
  }

  // Prevent concurrent duplicate executions of the exact same in-flight key
  if (inFlightKeys.has(key)) {
    res.status(409).json({
      error: {
        code: "IDEMPOTENCY_IN_FLIGHT",
        message: "A request with this idempotency key is currently being processed",
      },
    });
    return;
  }

  inFlightKeys.add(key);

  // Intercept response to cache it
  const originalSend = res.send.bind(res);
  res.send = function (body?: any): Response {
    inFlightKeys.delete(key);

    // Only cache successful or client error responses (don't cache 500 transient crashes)
    if (res.statusCode < 500) {
      idempotencyCache.set(key, {
        statusCode: res.statusCode,
        body,
        contentType: res.getHeader("content-type") as string | undefined,
        createdAt: Date.now(),
      });
    }

    return originalSend(body);
  };

  next();
}

export function clearIdempotencyCache(): void {
  idempotencyCache.clear();
  inFlightKeys.clear();
}
