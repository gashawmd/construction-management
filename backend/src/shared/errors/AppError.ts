export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const Errors = {
  validation: (fields: Record<string, string>) =>
    new AppError(422, "VALIDATION_ERROR", "Some fields are not valid", fields),
  unauthenticated: () => new AppError(401, "UNAUTHENTICATED", "Please log in"),
  forbidden: () => new AppError(403, "FORBIDDEN", "You do not have permission for this action"),
  // Also used for records of another organization, so their existence is not revealed.
  notFound: (what = "Record") => new AppError(404, "NOT_FOUND", `${what} was not found`),
  conflict: (message: string, fields?: Record<string, string>) =>
    new AppError(409, "CONFLICT", message, fields),
};
