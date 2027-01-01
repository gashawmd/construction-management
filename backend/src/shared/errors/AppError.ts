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
  invalidCredentials: () => new AppError(401, "INVALID_CREDENTIALS", "Username, email or password is wrong"),
  temporaryExpired: () =>
    new AppError(401, "TEMPORARY_PASSWORD_EXPIRED", "The temporary password has expired. Ask your administrator"),
  passwordChangeRequired: () =>
    new AppError(403, "PASSWORD_CHANGE_REQUIRED", "Change your temporary password first"),
  locked: () => new AppError(423, "ACCOUNT_LOCKED", "Account is locked. Try again later"),
  tooManyRequests: () => new AppError(429, "TOO_MANY_REQUESTS", "Too many attempts. Try again later"),
  validation: (fields: Record<string, string>) =>
    new AppError(422, "VALIDATION_ERROR", "Some fields are not valid", fields),
  unauthenticated: () => new AppError(401, "UNAUTHENTICATED", "Please log in"),
  forbidden: () => new AppError(403, "FORBIDDEN", "You do not have permission for this action"),
  // Also used for records of another organization, so their existence is not revealed.
  notFound: (what = "Record") => new AppError(404, "NOT_FOUND", `${what} was not found`),
  conflict: (message: string, fields?: Record<string, string>) =>
    new AppError(409, "CONFLICT", message, fields),
};
