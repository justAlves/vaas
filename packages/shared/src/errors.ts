export const ERROR_CODES = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  ENCODING_FAILED: "ENCODING_FAILED",
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

export interface ErrorBody {
  error: {
    status: number;
    code: ErrorCode;
    message: string;
  };
}

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string, status: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }

  toJSON(): ErrorBody {
    return {
      error: {
        status: this.status,
        code: this.code,
        message: this.message,
      },
    };
  }

  static badRequest(message = "Bad request") {
    return new AppError("BAD_REQUEST", message, 400);
  }

  static unauthorized(message = "Unauthorized") {
    return new AppError("UNAUTHORIZED", message, 401);
  }

  static forbidden(message = "Forbidden") {
    return new AppError("FORBIDDEN", message, 403);
  }

  static notFound(message = "Not found") {
    return new AppError("NOT_FOUND", message, 404);
  }

  static conflict(message = "Conflict") {
    return new AppError("CONFLICT", message, 409);
  }

  static validationError(message = "Validation error") {
    return new AppError("VALIDATION_ERROR", message, 422);
  }

  static rateLimited(message = "Too many requests") {
    return new AppError("RATE_LIMITED", message, 429);
  }

  static internal(message = "Internal server error") {
    return new AppError("INTERNAL_ERROR", message, 500);
  }

  static encodingFailed(message = "Encoding failed") {
    return new AppError("ENCODING_FAILED", message, 500);
  }
}
