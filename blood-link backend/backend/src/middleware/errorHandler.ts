import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof multer.MulterError) {
    let message = err.message;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File too large. Maximum allowed size is 5 MB";
    } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
      message = 'Invalid upload field. Use form field name "file"';
    } else if (err.code === "LIMIT_FILE_COUNT") {
      message = "Too many files. Upload only one file";
    }

    res.status(400).json({
      status: "error",
      message,
    });
    return;
  }

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));

    res.status(400).json({
      status: "error",
      message: errors[0]?.message || "Validation failed",
      errors,
    });
    return;
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;

  if (statusCode >= 500) {
    console.error(err);
  }

  const message =
    statusCode >= 500
      ? "Internal server error"
      : err instanceof AppError && err.message
        ? err.message
        : "Internal server error";

  res.status(statusCode).json({
    status: "error",
    message,
    ...(statusCode < 500 && err instanceof AppError && err.errors
      ? { errors: err.errors }
      : {}),
  });
};
