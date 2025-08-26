import winston from 'winston';
import { join } from 'path';

/**
 * Log levels for the application
 */
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

/**
 * Logger configuration interface
 */
export interface LoggerConfig {
  level: LogLevel;
  verbose: boolean;
  logToFile: boolean;
  logFilePath?: string;
  enableConsole: boolean;
}

/**
 * Default logger configuration
 */
const DEFAULT_CONFIG: LoggerConfig = {
  level: LogLevel.INFO,
  verbose: false,
  logToFile: false,
  enableConsole: true,
};

/**
 * Logger utility class for EPUB converter
 */
export class Logger {
  private winston: winston.Logger;
  private config: LoggerConfig;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.winston = this.createWinstonLogger();
  }

  /**
   * Create winston logger instance with configured transports
   */
  private createWinstonLogger(): winston.Logger {
    const transports: winston.transport[] = [];

    // Console transport
    if (this.config.enableConsole) {
      transports.push(
        new winston.transports.Console({
          level: this.config.verbose ? LogLevel.DEBUG : this.config.level,
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.timestamp({ format: 'HH:mm:ss' }),
            winston.format.printf(({ timestamp, level, message, ...meta }) => {
              const metaStr = Object.keys(meta).length
                ? ` ${JSON.stringify(meta)}`
                : '';
              return `${timestamp} [${level}]: ${message}${metaStr}`;
            })
          ),
        })
      );
    }

    // File transport
    if (this.config.logToFile) {
      const logFilePath =
        this.config.logFilePath || join(process.cwd(), 'epub-converter.log');
      transports.push(
        new winston.transports.File({
          filename: logFilePath,
          level: LogLevel.DEBUG, // Always log all levels to file
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.json()
          ),
          maxsize: 5242880, // 5MB
          maxFiles: 3,
        })
      );
    }

    return winston.createLogger({
      level: this.config.verbose ? LogLevel.DEBUG : this.config.level,
      transports,
      exitOnError: false,
    });
  }

  /**
   * Log error message
   */
  error(message: string, meta?: any): void {
    this.winston.error(message, meta);
  }

  /**
   * Log warning message
   */
  warn(message: string, meta?: any): void {
    this.winston.warn(message, meta);
  }

  /**
   * Log info message
   */
  info(message: string, meta?: any): void {
    this.winston.info(message, meta);
  }

  /**
   * Log debug message (only shown in verbose mode)
   */
  debug(message: string, meta?: any): void {
    this.winston.debug(message, meta);
  }

  /**
   * Log conversion start
   */
  logConversionStart(inputFile: string, outputFile: string): void {
    this.info('Starting conversion', {
      inputFile,
      outputFile,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log conversion completion
   */
  logConversionComplete(
    inputFile: string,
    outputFile: string,
    stats: any
  ): void {
    this.info('Conversion completed successfully', {
      inputFile,
      outputFile,
      stats,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log conversion error
   */
  logConversionError(inputFile: string, error: Error): void {
    this.error('Conversion failed', {
      inputFile,
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log validation result
   */
  logValidation(
    filePath: string,
    isValid: boolean,
    errors?: string[],
    warnings?: string[]
  ): void {
    if (isValid) {
      this.info('File validation passed', { filePath });
      if (warnings && warnings.length > 0) {
        warnings.forEach(warning =>
          this.warn(`Validation warning: ${warning}`, { filePath })
        );
      }
    } else {
      this.error('File validation failed', { filePath, errors });
    }
  }

  /**
   * Log batch processing start
   */
  logBatchStart(totalFiles: number): void {
    this.info(`Starting batch processing of ${totalFiles} files`);
  }

  /**
   * Log batch processing completion
   */
  logBatchComplete(summary: any): void {
    this.info('Batch processing completed', summary);
  }

  /**
   * Log processing step
   */
  logStep(step: string, details?: any): void {
    if (this.config.verbose) {
      this.debug(`Processing step: ${step}`, details);
    }
  }

  /**
   * Log file operation
   */
  logFileOperation(
    operation: string,
    filePath: string,
    success: boolean,
    error?: Error
  ): void {
    if (success) {
      this.debug(`File operation successful: ${operation}`, { filePath });
    } else {
      this.error(`File operation failed: ${operation}`, {
        filePath,
        error: error?.message,
        stack: error?.stack,
      });
    }
  }

  /**
   * Log conversion statistics
   */
  logConversionStats(stats: {
    totalCharacters: number;
    convertedCharacters: number;
    conversionRate: number;
    processingTime: number;
  }): void {
    this.info('Conversion statistics', stats);
  }

  /**
   * Update logger configuration
   */
  updateConfig(newConfig: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.winston = this.createWinstonLogger();
  }

  /**
   * Get current configuration
   */
  getConfig(): LoggerConfig {
    return { ...this.config };
  }

  /**
   * Enable verbose mode
   */
  enableVerbose(): void {
    this.updateConfig({ verbose: true });
  }

  /**
   * Disable verbose mode
   */
  disableVerbose(): void {
    this.updateConfig({ verbose: false });
  }

  /**
   * Enable file logging
   */
  enableFileLogging(logFilePath?: string): void {
    const config: Partial<LoggerConfig> = { logToFile: true };
    if (logFilePath) {
      config.logFilePath = logFilePath;
    }
    this.updateConfig(config);
  }

  /**
   * Disable file logging
   */
  disableFileLogging(): void {
    this.updateConfig({ logToFile: false });
  }

  /**
   * Close logger and cleanup resources
   */
  close(): void {
    this.winston.close();
  }
}

/**
 * Global logger instance
 */
let globalLogger: Logger | null = null;

/**
 * Initialize global logger
 */
export function initializeLogger(config?: Partial<LoggerConfig>): Logger {
  globalLogger = new Logger(config);
  return globalLogger;
}

/**
 * Get global logger instance
 */
export function getLogger(): Logger {
  if (!globalLogger) {
    globalLogger = new Logger();
  }
  return globalLogger;
}

/**
 * Create a new logger instance
 */
export function createLogger(config?: Partial<LoggerConfig>): Logger {
  return new Logger(config);
}

/**
 * Cleanup global logger
 */
export function closeLogger(): void {
  if (globalLogger) {
    globalLogger.close();
    globalLogger = null;
  }
}
