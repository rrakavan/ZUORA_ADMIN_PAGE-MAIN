// Error types for better type safety and error handling

// Base error interface for API responses
export interface ApiErrorResponse {
  error: string;
  details?: string;
  reasons?: Array<{
    code: number;
    message: string;
  }>;
}

// Extended error type that includes API response data
export interface ApiError extends Error {
  response?: {
    data?: ApiErrorResponse;
    status: number;
    statusText?: string;
  };
  request?: any;
  config?: any;
}

// Specific error types for different scenarios
export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NetworkError extends Error {
  constructor(message: string = 'Network error. Please check your connection.') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class NotFoundError extends Error {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized access') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ServerError extends Error {
  constructor(message: string = 'Server error. Please try again later.') {
    super(message);
    this.name = 'ServerError';
  }
}

// Type guard functions
export const isApiError = (error: unknown): error is ApiError => {
  return error instanceof Error && 'response' in error;
};

export const isValidationError = (error: unknown): error is ValidationError => {
  return error instanceof ValidationError;
};

export const isNetworkError = (error: unknown): error is NetworkError => {
  return error instanceof NetworkError;
};

export const isNotFoundError = (error: unknown): error is NotFoundError => {
  return error instanceof NotFoundError;
};

export const isUnauthorizedError = (error: unknown): error is UnauthorizedError => {
  return error instanceof UnauthorizedError;
};

export const isServerError = (error: unknown): error is ServerError => {
  return error instanceof ServerError;
};

// Error message extraction utility
export const getErrorMessage = (error: unknown): string => {
  if (isApiError(error)) {
    // Try to get message from API response
    if (error.response?.data?.reasons?.[0]?.message) {
      return error.response.data.reasons[0].message;
    }
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    if (error.response?.data?.details) {
      return error.response.data.details;
    }
    // Fall back to status-based messages
    switch (error.response?.status) {
      case 400:
        return 'Invalid request. Please check your input.';
      case 401:
        return 'Unauthorized. Please log in again.';
      case 403:
        return 'Access denied. You do not have permission to perform this action.';
      case 404:
        return 'Resource not found.';
      case 409:
        return 'Conflict. The resource already exists or is in an invalid state.';
      case 422:
        return 'Validation error. Please check your input.';
      case 429:
        return 'Too many requests. Please try again later.';
      case 500:
        return 'Server error. Please try again later.';
      case 502:
        return 'Bad gateway. The server is temporarily unavailable.';
      case 503:
        return 'Service unavailable. Please try again later.';
      default:
        return error.message || 'An unexpected error occurred.';
    }
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unexpected error occurred.';
};

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Get error severity based on error type
export const getErrorSeverity = (error: unknown): ErrorSeverity => {
  if (isUnauthorizedError(error)) {
    return ErrorSeverity.HIGH;
  }
  
  if (isServerError(error)) {
    return ErrorSeverity.HIGH;
  }
  
  if (isNetworkError(error)) {
    return ErrorSeverity.MEDIUM;
  }
  
  if (isValidationError(error)) {
    return ErrorSeverity.LOW;
  }
  
  if (isNotFoundError(error)) {
    return ErrorSeverity.MEDIUM;
  }
  
  return ErrorSeverity.MEDIUM;
};
