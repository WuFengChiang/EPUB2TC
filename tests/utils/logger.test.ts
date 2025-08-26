import {
  Logger,
  LogLevel,
  initializeLogger,
  getLogger,
  createLogger,
  closeLogger,
} from '../../src/utils/logger';
import winston from 'winston';

// Mock winston to avoid actual logging during tests
jest.mock('winston', () => ({
  createLogger: jest.fn().mockReturnValue({
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    close: jest.fn(),
  }),
  transports: {
    Console: jest.fn(),
    File: jest.fn(),
  },
  format: {
    combine: jest.fn(),
    colorize: jest.fn(),
    timestamp: jest.fn(),
    printf: jest.fn(),
    errors: jest.fn(),
    json: jest.fn(),
  },
}));

describe('Logger', () => {
  let logger: Logger;
  let mockWinstonLogger: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockWinstonLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
      debug: jest.fn(),
      close: jest.fn(),
    };
    (winston.createLogger as jest.Mock).mockReturnValue(mockWinstonLogger);
    logger = new Logger();
  });

  afterEach(() => {
    logger.close();
  });

  describe('Constructor and Configuration', () => {
    it('should create logger with default configuration', () => {
      const config = logger.getConfig();
      expect(config.level).toBe(LogLevel.INFO);
      expect(config.verbose).toBe(false);
      expect(config.logToFile).toBe(false);
      expect(config.enableConsole).toBe(true);
    });

    it('should create logger with custom configuration', () => {
      const customLogger = new Logger({
        level: LogLevel.DEBUG,
        verbose: true,
        logToFile: true,
        logFilePath: '/custom/path.log',
      });

      const config = customLogger.getConfig();
      expect(config.level).toBe(LogLevel.DEBUG);
      expect(config.verbose).toBe(true);
      expect(config.logToFile).toBe(true);
      expect(config.logFilePath).toBe('/custom/path.log');

      customLogger.close();
    });

    it('should update configuration', () => {
      logger.updateConfig({ verbose: true, level: LogLevel.DEBUG });

      const config = logger.getConfig();
      expect(config.verbose).toBe(true);
      expect(config.level).toBe(LogLevel.DEBUG);
    });
  });

  describe('Basic Logging Methods', () => {
    it('should log error messages', () => {
      const message = 'Test error message';
      const meta = { file: 'test.epub' };

      logger.error(message, meta);

      expect(mockWinstonLogger.error).toHaveBeenCalledWith(message, meta);
    });

    it('should log warning messages', () => {
      const message = 'Test warning message';
      const meta = { file: 'test.epub' };

      logger.warn(message, meta);

      expect(mockWinstonLogger.warn).toHaveBeenCalledWith(message, meta);
    });

    it('should log info messages', () => {
      const message = 'Test info message';
      const meta = { file: 'test.epub' };

      logger.info(message, meta);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(message, meta);
    });

    it('should log debug messages', () => {
      const message = 'Test debug message';
      const meta = { file: 'test.epub' };

      logger.debug(message, meta);

      expect(mockWinstonLogger.debug).toHaveBeenCalledWith(message, meta);
    });
  });

  describe('Specialized Logging Methods', () => {
    it('should log conversion start', () => {
      const inputFile = 'input.epub';
      const outputFile = 'output.epub';

      logger.logConversionStart(inputFile, outputFile);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'Starting conversion',
        expect.objectContaining({
          inputFile,
          outputFile,
          timestamp: expect.any(String),
        })
      );
    });

    it('should log conversion completion', () => {
      const inputFile = 'input.epub';
      const outputFile = 'output.epub';
      const stats = { totalCharacters: 1000, convertedCharacters: 800 };

      logger.logConversionComplete(inputFile, outputFile, stats);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'Conversion completed successfully',
        expect.objectContaining({
          inputFile,
          outputFile,
          stats,
          timestamp: expect.any(String),
        })
      );
    });

    it('should log conversion error', () => {
      const inputFile = 'input.epub';
      const error = new Error('Test error');

      logger.logConversionError(inputFile, error);

      expect(mockWinstonLogger.error).toHaveBeenCalledWith(
        'Conversion failed',
        expect.objectContaining({
          inputFile,
          error: error.message,
          stack: error.stack,
          timestamp: expect.any(String),
        })
      );
    });

    it('should log successful validation', () => {
      const filePath = 'test.epub';
      const warnings = ['Warning 1', 'Warning 2'];

      logger.logValidation(filePath, true, [], warnings);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'File validation passed',
        { filePath }
      );
      expect(mockWinstonLogger.warn).toHaveBeenCalledTimes(2);
    });

    it('should log failed validation', () => {
      const filePath = 'test.epub';
      const errors = ['Error 1', 'Error 2'];

      logger.logValidation(filePath, false, errors);

      expect(mockWinstonLogger.error).toHaveBeenCalledWith(
        'File validation failed',
        { filePath, errors }
      );
    });

    it('should log batch processing start', () => {
      const totalFiles = 5;

      logger.logBatchStart(totalFiles);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'Starting batch processing of 5 files',
        undefined
      );
    });

    it('should log batch processing completion', () => {
      const summary = { totalFiles: 5, successfulFiles: 4, failedFiles: 1 };

      logger.logBatchComplete(summary);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'Batch processing completed',
        summary
      );
    });

    it('should log processing steps in verbose mode', () => {
      logger.updateConfig({ verbose: true });
      const step = 'Parsing HTML';
      const details = { file: 'chapter1.html' };

      logger.logStep(step, details);

      expect(mockWinstonLogger.debug).toHaveBeenCalledWith(
        'Processing step: Parsing HTML',
        details
      );
    });

    it('should not log processing steps in non-verbose mode', () => {
      logger.updateConfig({ verbose: false });
      const step = 'Parsing HTML';

      logger.logStep(step);

      expect(mockWinstonLogger.debug).not.toHaveBeenCalled();
    });

    it('should log successful file operations', () => {
      const operation = 'read';
      const filePath = 'test.epub';

      logger.logFileOperation(operation, filePath, true);

      expect(mockWinstonLogger.debug).toHaveBeenCalledWith(
        'File operation successful: read',
        { filePath }
      );
    });

    it('should log failed file operations', () => {
      const operation = 'write';
      const filePath = 'test.epub';
      const error = new Error('Permission denied');

      logger.logFileOperation(operation, filePath, false, error);

      expect(mockWinstonLogger.error).toHaveBeenCalledWith(
        'File operation failed: write',
        {
          filePath,
          error: error.message,
          stack: error.stack,
        }
      );
    });

    it('should log conversion statistics', () => {
      const stats = {
        totalCharacters: 1000,
        convertedCharacters: 800,
        conversionRate: 0.8,
        processingTime: 1500,
      };

      logger.logConversionStats(stats);

      expect(mockWinstonLogger.info).toHaveBeenCalledWith(
        'Conversion statistics',
        stats
      );
    });
  });

  describe('Configuration Methods', () => {
    it('should enable verbose mode', () => {
      logger.enableVerbose();
      expect(logger.getConfig().verbose).toBe(true);
    });

    it('should disable verbose mode', () => {
      logger.disableVerbose();
      expect(logger.getConfig().verbose).toBe(false);
    });

    it('should enable file logging', () => {
      const logPath = '/custom/log.txt';
      logger.enableFileLogging(logPath);

      const config = logger.getConfig();
      expect(config.logToFile).toBe(true);
      expect(config.logFilePath).toBe(logPath);
    });

    it('should disable file logging', () => {
      logger.disableFileLogging();
      expect(logger.getConfig().logToFile).toBe(false);
    });
  });

  describe('Cleanup', () => {
    it('should close winston logger', () => {
      logger.close();
      expect(mockWinstonLogger.close).toHaveBeenCalled();
    });
  });
});

describe('Global Logger Functions', () => {
  afterEach(() => {
    closeLogger();
  });

  it('should initialize global logger', () => {
    const config = { verbose: true, level: LogLevel.DEBUG };
    const logger = initializeLogger(config);

    expect(logger).toBeInstanceOf(Logger);
    expect(logger.getConfig().verbose).toBe(true);
    expect(logger.getConfig().level).toBe(LogLevel.DEBUG);
  });

  it('should get global logger instance', () => {
    const logger1 = getLogger();
    const logger2 = getLogger();

    expect(logger1).toBe(logger2); // Should return same instance
  });

  it('should create new logger instance', () => {
    const config = { verbose: true };
    const logger = createLogger(config);

    expect(logger).toBeInstanceOf(Logger);
    expect(logger.getConfig().verbose).toBe(true);
  });

  it('should close global logger', () => {
    const logger = getLogger();
    const closeSpy = jest.spyOn(logger, 'close');

    closeLogger();

    expect(closeSpy).toHaveBeenCalled();
  });
});

describe('LogLevel Enum', () => {
  it('should have correct log level values', () => {
    expect(LogLevel.ERROR).toBe('error');
    expect(LogLevel.WARN).toBe('warn');
    expect(LogLevel.INFO).toBe('info');
    expect(LogLevel.DEBUG).toBe('debug');
  });
});
