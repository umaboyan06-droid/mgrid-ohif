import { Request, Response, NextFunction } from "express";
import { AppError, InternalError } from "../domain/errors/app-errors.js";
import { logger, logError } from "../shared/logger.js";

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        code: err.statusCode,
      },
    });
    return;
  }

  logError(err);
  res.status(500).json({
    success: false,
    error: {
      message: "Internal server error",
      code: 500,
    },
  });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: {
      message: "Route not found",
      code: 404,
    },
  });
}

export function requestLogger(req: Request, _res: Response, next: NextFunction): void {
  logger.info({ method: req.method, path: req.path }, "Incoming request");
  next();
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
