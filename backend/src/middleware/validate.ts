import type { RequestHandler, Response } from "express";
import type { z } from "zod";
import { Errors } from "../shared/errors/AppError";

type Schemas = { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType };

// Express 5 makes req.query read-only, so parsed values are kept in res.locals.
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, res, next) => {
    const fields: Record<string, string> = {};
    const input: Record<string, unknown> = {};

    for (const part of ["params", "query", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) input[part] = result.data;
      else for (const issue of result.error.issues) fields[issue.path.join(".") || part] ??= issue.message;
    }

    if (Object.keys(fields).length) throw Errors.validation(fields);
    res.locals.input = input;
    next();
  };

export const input = <T>(res: Response) => res.locals.input as T;
