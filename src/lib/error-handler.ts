// Error handling utilities and custom hooks

import React, { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  ApiError, 
  getErrorMessage, 
  getErrorSeverity, 
  ErrorSeverity,
  isApiError,
  ValidationError,
  NetworkError,
  NotFoundError,
  UnauthorizedError,
  ServerError
} from "@/types/errors";

// Error handler utility for consistent error processing
export const handleApiError = (error: unknown): string => {
  const message = getErrorMessage(error);
  const severity = getErrorSeverity(error);
  
  // Log error based on severity
  if (severity === ErrorSeverity.CRITICAL || severity === ErrorSeverity.HIGH) {
    console.error('High severity error:', error);
  } else if (severity === ErrorSeverity.MEDIUM) {
    console.warn('Medium severity error:', error);
  }
  
  return message;
};

// Custom hook for API mutations with consistent error handling
export const useApiMutation = <TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData) => void;
    onError?: (error: unknown) => void;
    successMessage?: string;
    errorMessage?: string;
    invalidateQueries?: string[][];
  }
) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      if (options?.successMessage) {
        toast({
          title: "Success",
          description: options.successMessage,
        });
      }
      
      if (options?.onSuccess) {
        options.onSuccess(data);
      }
      
      // Invalidate specified queries
      if (options?.invalidateQueries) {
        options.invalidateQueries.forEach(queryKey => {
          queryClient.invalidateQueries({ queryKey });
        });
      }
    },
    onError: (error) => {
      const errorMessage = options?.errorMessage || handleApiError(error);
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      
      if (options?.onError) {
        options.onError(error);
      }
    },
  });
};

// Custom hook for handling form submission errors
export const useFormErrorHandler = () => {
  const { toast } = useToast();

  const handleFormError = (error: unknown, field?: string) => {
    const message = getErrorMessage(error);
    
    toast({
      title: "Validation Error",
      description: field ? `${field}: ${message}` : message,
      variant: "destructive",
    });
  };

  return { handleFormError };
};

// Custom hook for handling async operations with loading states
export const useAsyncOperation = <TData>(
  operation: () => Promise<TData>,
  options?: {
    onSuccess?: (data: TData) => void;
    onError?: (error: unknown) => void;
    successMessage?: string;
  }
) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const execute = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await operation();
      
      if (options?.successMessage) {
        toast({
          title: "Success",
          description: options.successMessage,
        });
      }
      
      if (options?.onSuccess) {
        options.onSuccess(result);
      }
      
      return result;
    } catch (err) {
      setError(err);
      
      const errorMessage = handleApiError(err);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      
      if (options?.onError) {
        options.onError(err);
      }
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    execute,
    isLoading,
    error,
    clearError: () => setError(null),
  };
};

// Error boundary helper for React components
export const createErrorBoundary = (fallback: React.ComponentType<{ error: Error }>) => {
  return class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error: Error | null }
  > {
    constructor(props: { children: React.ReactNode }) {
      super(props);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      console.error('Error boundary caught an error:', error, errorInfo);
    }

    render() {
      if (this.state.hasError && this.state.error) {
        const FallbackComponent = fallback;
        return <FallbackComponent error={this.state.error} />;
      }

      return this.props.children;
    }
  };
};

// Utility to retry failed operations
export const withRetry = <T extends (...args: any[]) => Promise<any>>(
  fn: T,
  maxRetries: number = 3,
  delay: number = 1000
): T => {
  return (async (...args: Parameters<T>) => {
    let lastError: unknown;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error;
        
        // Don't retry on certain error types
        if (
          error instanceof ValidationError ||
          error instanceof UnauthorizedError ||
          (isApiError(error) && error.response?.status === 400)
        ) {
          throw error;
        }
        
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt)));
        }
      }
    }
    
    throw lastError;
  }) as T;
};
