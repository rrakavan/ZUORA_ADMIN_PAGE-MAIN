// Shared data state components for consistent UI patterns
// Eliminates duplication across pages and provides standardized loading/error/empty states

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, RefreshCw, FileX, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// Loading state component
interface LoadingStateProps {
  title?: string;
  description?: string;
  className?: string;
  showSkeleton?: boolean;
  skeletonCount?: number;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  title = "Loading...",
  description,
  className,
  showSkeleton = true,
  skeletonCount = 3,
}) => {
  if (!showSkeleton) {
    return (
      <div className={cn("flex items-center justify-center py-8", className)}>
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm text-muted-foreground">{title}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6 animate-fade-in", className)}>
      <div>
        <Skeleton className="h-8 w-64" />
        {description && <Skeleton className="h-4 w-96 mt-2" />}
      </div>
      
      {Array.from({ length: skeletonCount }).map((_, i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  );
};

// Error state component
interface ErrorStateProps {
  error?: unknown;
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  showRetry?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  error,
  title = "Something went wrong",
  description,
  onRetry,
  className,
  showRetry = true,
}) => {
  const errorMessage = error instanceof Error ? error.message : 
    typeof error === 'string' ? error : 
    description || 'An unexpected error occurred';

  return (
    <div className={cn("flex items-center justify-center py-8", className)}>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertCircle className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{errorMessage}</CardDescription>
        </CardHeader>
        {showRetry && onRetry && (
          <CardContent className="text-center">
            <Button onClick={onRetry} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

// Empty state component
interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No data available",
  description = "There's nothing to show here yet.",
  action,
  icon = <FileX className="h-12 w-12 text-muted-foreground" />,
  className,
}) => {
  return (
    <div className={cn("flex items-center justify-center py-8", className)}>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted/10">
            {icon}
          </div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        {action && (
          <CardContent className="text-center">
            {action}
          </CardContent>
        )}
      </Card>
    </div>
  );
};

// Alert-based error state (simpler version)
interface ErrorAlertProps {
  error?: unknown;
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  title = "Error",
  description,
  onRetry,
  className,
}) => {
  const errorMessage = error instanceof Error ? error.message : 
    typeof error === 'string' ? error : 
    description || 'An unexpected error occurred';

  return (
    <Alert variant="destructive" className={className}>
      <AlertCircle className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <div>
          <div className="font-medium">{title}</div>
          <div className="text-sm">{errorMessage}</div>
        </div>
        {onRetry && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRetry}
            className="ml-4 gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
};

// Page-level loading state with specific layouts
interface PageLoadingStateProps {
  layout?: 'dashboard' | 'list' | 'form' | 'grid';
  className?: string;
}

export const PageLoadingState: React.FC<PageLoadingStateProps> = ({
  layout = 'dashboard',
  className,
}) => {
  const layouts = {
    dashboard: (
      <div className="space-y-6 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-7">
          <Skeleton className="lg:col-span-4 h-96" />
          <Skeleton className="lg:col-span-3 h-96" />
        </div>
      </div>
    ),
    list: (
      <div className="space-y-4 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    ),
    form: (
      <div className="space-y-6 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-32" />
      </div>
    ),
    grid: (
      <div className="space-y-6 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    ),
  };

  return (
    <div className={cn("", className)}>
      {layouts[layout]}
    </div>
  );
};

// Data wrapper component that handles loading/error/empty states
interface DataStateWrapperProps {
  isLoading: boolean;
  error?: unknown;
  isEmpty?: boolean;
  loadingComponent?: React.ReactNode;
  errorComponent?: React.ReactNode;
  emptyComponent?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const DataStateWrapper: React.FC<DataStateWrapperProps> = ({
  isLoading,
  error,
  isEmpty = false,
  loadingComponent,
  errorComponent,
  emptyComponent,
  children,
  className,
}) => {
  if (isLoading) {
    return loadingComponent || <LoadingState className={className} />;
  }

  if (error) {
    return errorComponent || <ErrorState error={error} className={className} />;
  }

  if (isEmpty) {
    return emptyComponent || <EmptyState className={className} />;
  }

  return <div className={className}>{children}</div>;
};
