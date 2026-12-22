import type { Response } from "express";

export function ok<T>(res: Response, data: T, meta?: unknown) {
  return res.json(meta ? { data, meta } : { data });
}

export function created<T>(res: Response, data: T) {
  return res.status(201).json({ data });
}
