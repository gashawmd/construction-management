import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { AppError, Errors } from "../shared/errors/AppError";
import { logger } from "../shared/utils/logger";

export const notFoundHandler: RequestHandler = () => {
  throw Errors.notFound("Route");
};

function toAppError(err: unknown): AppError | null {
  if (err instanceof AppError) return err;
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return Errors.conflict("This record already exists");
    if (err.code === "P2025") return Errors.notFound();
  }
  // Errors raised by express.json()
  const status = (err as { status?: number })?.status;
  if (status === 400) return new AppError(400, "BAD_REQUEST", "The request body is not valid JSON");
  if (status === 413) return new AppError(413, "PAYLOAD_TOO_LARGE", "The request body is too large");
  return null;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const known = toAppError(err);
  if (!known) {
    logger.error("Unhandled error", { reference: req.requestId, stack: (err as Error)?.stack });
  }
  res.status(known?.status ?? 500).json({
    error: {
      code: known?.code ?? "INTERNAL_ERROR",
      message: known?.message ?? "Something went wrong",
      fields: known?.fields,
      reference: req.requestId,
    },
  });
};
