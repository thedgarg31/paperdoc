import type { Response } from "express";

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data, requestId: res.locals.requestId });
}

export function fail(res: Response, message: string, status = 400, details?: unknown) {
  return res.status(status).json({
    success: false,
    error: { message, details },
    requestId: res.locals.requestId,
  });
}
