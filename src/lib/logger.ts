// Logging utility for environment-aware logging

// Log levels
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

// Logger configuration
interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableRemote?: boolean;
  remoteEndpoint?: string;
}

// Default configuration based on environment
const getDefaultConfig = (): LoggerConfig => {
  const isDevelopment = import.meta.env.DEV;
  const isProduction = import.meta.env.PROD;
  
  return {
    level: isDevelopment ? LogLevel.DEBUG : LogLevel.WARN,
    enableConsole: isDevelopment,
    enableRemote: isProduction,
    remoteEndpoint: isProduction ? '/api/logs' : undefined,
  };
};

// Logger class
class Logger {
  private config: LoggerConfig;

  constructor(config?: Partial<LoggerConfig>) {
    this.config = { ...getDefaultConfig(), ...config };
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.config.level;
  }

  private formatMessage(level: string, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] ${level.toUpperCase()}:`;
    
    if (data !== undefined) {
      return `${prefix} ${message}`;
    }
    
    return `${prefix} ${message}`;
  }

  private logToConsole(level: string, message: string, data?: any): void {
    if (!this.config.enableConsole) return;

    const formattedMessage = this.formatMessage(level, message);
    
    switch (level.toLowerCase()) {
      case 'debug':
        console.debug(formattedMessage, data);
        break;
      case 'info':
        console.info(formattedMessage, data);
        break;
      case 'warn':
        console.warn(formattedMessage, data);
        break;
      case 'error':
        console.error(formattedMessage, data);
        break;
      default:
        console.log(formattedMessage, data);
    }
  }

  private async logToRemote(level: string, message: string, data?: any): Promise<void> {
    if (!this.config.enableRemote || !this.config.remoteEndpoint) return;

    try {
      const logEntry = {
        timestamp: new Date().toISOString(),
        level: level.toLowerCase(),
        message,
        data,
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      await fetch(this.config.remoteEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(logEntry),
      });
    } catch (error) {
      // Fallback to console if remote logging fails
      console.error('Failed to send log to remote endpoint:', error);
    }
  }

  private async log(level: LogLevel, levelName: string, message: string, data?: any): Promise<void> {
    if (!this.shouldLog(level)) return;

    this.logToConsole(levelName, message, data);
    
    if (this.config.enableRemote) {
      await this.logToRemote(levelName, message, data);
    }
  }

  // Public logging methods
  debug(message: string, data?: any): void {
    this.log(LogLevel.DEBUG, 'debug', message, data);
  }

  info(message: string, data?: any): void {
    this.log(LogLevel.INFO, 'info', message, data);
  }

  warn(message: string, data?: any): void {
    this.log(LogLevel.WARN, 'warn', message, data);
  }

  error(message: string, error?: any): void {
    this.log(LogLevel.ERROR, 'error', message, error);
  }

  // Specialized logging methods
  apiCall(method: string, url: string, data?: any): void {
    this.debug(`API ${method.toUpperCase()} ${url}`, data);
  }

  apiResponse(method: string, url: string, status: number, data?: any): void {
    const level = status >= 400 ? LogLevel.ERROR : LogLevel.DEBUG;
    const levelName = status >= 400 ? 'error' : 'debug';
    this.log(level, levelName, `API ${method.toUpperCase()} ${url} - ${status}`, data);
  }

  userAction(action: string, data?: any): void {
    this.info(`User action: ${action}`, data);
  }

  performance(operation: string, duration: number, data?: any): void {
    this.info(`Performance: ${operation} took ${duration}ms`, data);
  }

  // Configuration methods
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  enableConsole(enable: boolean): void {
    this.config.enableConsole = enable;
  }

  enableRemote(enable: boolean, endpoint?: string): void {
    this.config.enableRemote = enable;
    if (endpoint) {
      this.config.remoteEndpoint = endpoint;
    }
  }
}

// Create default logger instance
export const logger = new Logger();

// Export logger class for custom instances
export { Logger };

// Convenience functions for quick logging
export const logDebug = (message: string, data?: any) => logger.debug(message, data);
export const logInfo = (message: string, data?: any) => logger.info(message, data);
export const logWarn = (message: string, data?: any) => logger.warn(message, data);
export const logError = (message: string, error?: any) => logger.error(message, error);

// Performance logging helper
export const logPerformance = (operation: string, fn: () => any): any => {
  const start = performance.now();
  const result = fn();
  const duration = performance.now() - start;
  logger.performance(operation, duration);
  return result;
};

// Async performance logging helper
export const logAsyncPerformance = async <T>(operation: string, fn: () => Promise<T>): Promise<T> => {
  const start = performance.now();
  const result = await fn();
  const duration = performance.now() - start;
  logger.performance(operation, duration);
  return result;
};
