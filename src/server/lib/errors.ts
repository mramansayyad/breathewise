export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR",
    isOperational = true,
    details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(message, 400, "BAD_REQUEST", true, details);
  }

  static notFound(message = "Resource not found"): AppError {
    return new AppError(message, 404, "NOT_FOUND", true);
  }

  static rateLimited(message = "Too many requests. Please try again later."): AppError {
    return new AppError(message, 429, "RATE_LIMITED", true);
  }

  static internal(message = "Internal server error"): AppError {
    return new AppError(message, 500, "INTERNAL_SERVER_ERROR", false);
  }

  static badGateway(message = "External upstream provider error"): AppError {
    return new AppError(message, 502, "BAD_GATEWAY", true);
  }
}
