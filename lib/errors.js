class AppError extends Error {
  constructor(message, status, code, errors = null) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', errors = {}) {
    super(message, 400, 'ValidationError', errors);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NotFound', null);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict', errors = null) {
    super(message, 409, 'Conflict', errors);
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
};
