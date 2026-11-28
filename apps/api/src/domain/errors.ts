export class DomainError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code: string = "DOMAIN_ERROR", statusCode: number = 400) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string = "Resource not found", code: string = "NOT_FOUND") {
    super(message, code, 404);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message: string = "Authentication required", code: string = "UNAUTHORIZED") {
    super(message, code, 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message: string = "Insufficient permissions", code: string = "FORBIDDEN") {
    super(message, code, 403);
  }
}

export class NotCurrentOwnerError extends DomainError {
  constructor(
    message: string = "Action restricted: you are not the assigned owner of this referral",
    code: string = "NOT_CURRENT_OWNER"
  ) {
    super(message, code, 403);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string = "Conflict with existing state", code: string = "CONFLICT") {
    super(message, code, 409);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string = "Invalid request payload", code: string = "INVALID_REQUEST") {
    super(message, code, 400);
  }
}
