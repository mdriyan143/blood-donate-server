import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} does not exist` });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message, details: error.details });
    return;
  }
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE" ? "The image must be 2 MB or smaller" : error.message;
    res.status(400).json({ message });
    return;
  }
  // body-parser errors carry a status and are safe to describe.
  if (typeof error?.status === "number" && error.status < 500) {
    res.status(error.status).json({ message: "The request body could not be read" });
    return;
  }
  if (env.NODE_ENV !== "test") console.error(error);
  res.status(500).json({ message: "Something went wrong on our side. Please try again." });
};
