import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "./logger.js";

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function requestLogger(req: Request, _res: Response, next: NextFunction): void {
  logger.info({ method: req.method, path: req.path, query: req.query }, "Incoming AI server request");
  next();
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    logger.warn({ errors: err.errors }, "AI server validation error");
    res.status(400).json({
      success: false,
      error: {
        message: err.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; "),
        code: 400,
      },
    });
    return;
  }

  logger.error({ error: err.message, stack: err.stack }, "Unhandled AI server error");
  res.status(500).json({
    success: false,
    error: {
      message: "Internal AI server error",
      code: 500,
    },
  });
}
