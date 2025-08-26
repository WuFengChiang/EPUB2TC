import {
  ErrorLoggerIntegration,
  initializeErrorLogger,
  getErrorLogger,
  handleError,
  attemptRecovery,
  hasBlockingErrors,
  generateErrorSummary,
} from '../../src/utils/error-logger-integration';
import {
  ValidationError,
  ConversionError,
  FileSystemError,
  ErrorHandler,
} from '../../src/utils/errors';
import { Logger, createLogger } from '../../src/utils/logger';

// Mock console.log to avoid test output pollution
const originalConsoleLog = console.log;
beforeAll(() => {
  console.log = jest.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
});

describe('錯誤日誌整合系統測試', () => {
  let mockLogger: Logger;
  let errorLogger: ErrorLoggerIntegration;

  beforeEach(() => {
    // 建立測試用的日誌器（不輸出到控制台）
    mockLogger = createLogger({
      enableConsole: false,
      logToFile: false,
    });

    // 清除錯誤處理器狀態
    ErrorHandler.getInstance().clearReports();

    errorLogger = new ErrorLoggerIntegration(mockLogger);
  });

  describe('ErrorLoggerIntegration', () => {
    it('應該正確處理和記錄錯誤', () => {
      const error = new ValidationError(
        'Test validation error',
        '/test/file.epub',
        'FILE_NOT_FOUND'
      );

      const report = errorLogger.handleAndLogError(error, {
        operation: 'test',
      });

      expect(report.error.type).toBe('VALIDATION');
      expect(report.userMessage).toContain('找不到檔案');
      expect(report.severity).toBe('HIGH');
    });

    it('應該正確處理批次錯誤', () => {
      const errors = [
        new ValidationError('Error 1', '/file1.epub', 'FILE_NOT_FOUND'),
        new ConversionError('Error 2', 'TEXT_CONVERSION_FAILED'),
        new FileSystemError('Error 3', 'READ', '/file3.epub'),
      ];

      const result = errorLogger.handleBatchErrors(errors, {
        batchId: 'test-batch',
      });

      expect(result.reports).toHaveLength(3);
      expect(result.canContinue).toBe(true); // 沒有太多嚴重錯誤
      expect(result.summary).toContain('處理了 3 個錯誤');
    });

    it('應該在嚴重錯誤過多時建議停止處理', () => {
      const errors = Array(6)
        .fill(null)
        .map(
          (_, index) =>
            new ValidationError(
              `Error ${index}`,
              `/file${index}.epub`,
              'CORRUPTED_EPUB'
            )
        );

      const result = errorLogger.handleBatchErrors(errors);

      expect(result.canContinue).toBe(false);
      expect(result.summary).toContain('可以繼續處理: 否');
    });

    it('應該能夠嘗試錯誤恢復', async () => {
      const conversionError = new ConversionError(
        'Conversion failed',
        'TEXT_CONVERSION_FAILED',
        '測試文字'
      );

      const recovered = await errorLogger.attemptErrorRecovery(conversionError);

      // 轉換錯誤應該能夠恢復（使用 PRESERVE_ORIGINAL 策略）
      expect(recovered).toBe(true);
    });

    it('應該能夠檢測阻塞性錯誤', () => {
      // 先添加一些低級錯誤
      const lowError = new ConversionError(
        'Low error',
        'SPECIAL_CHARACTER_ERROR'
      );
      errorLogger.handleAndLogError(lowError);

      expect(errorLogger.hasBlockingErrors()).toBe(false);

      // 添加高級錯誤
      const highError = new ValidationError(
        'High error',
        '/test.epub',
        'CORRUPTED_EPUB'
      );
      errorLogger.handleAndLogError(highError);

      expect(errorLogger.hasBlockingErrors()).toBe(true);
    });

    it('應該能夠生成錯誤統計', () => {
      const errors = [
        new ValidationError('Error 1', '/file1.epub', 'FILE_NOT_FOUND'),
        new ConversionError('Error 2', 'TEXT_CONVERSION_FAILED'),
        new ConversionError('Error 3', 'ENCODING_ERROR'),
      ];

      errors.forEach(error => errorLogger.handleAndLogError(error));

      const stats = errorLogger.getErrorStatistics();

      expect(stats.totalErrors).toBe(3);
      expect(stats.errorsBySeverity['HIGH']).toBe(1); // ValidationError
      expect(stats.errorsBySeverity['MEDIUM']).toBe(1); // ENCODING_ERROR
      expect(stats.errorsBySeverity['LOW']).toBe(1); // TEXT_CONVERSION_FAILED
      expect(stats.errorsByType['VALIDATION']).toBe(1);
      expect(stats.errorsByType['CONVERSION']).toBe(2);
    });

    it('應該能夠配置錯誤處理選項', () => {
      const spy = jest.spyOn(mockLogger, 'enableVerbose');

      errorLogger.configureErrorHandling({
        enableVerboseLogging: true,
        enableFileLogging: false,
      });

      expect(spy).toHaveBeenCalled();
    });

    it('應該能夠清除錯誤記錄', () => {
      const error = new ValidationError('Test', '/test.epub', 'FILE_NOT_FOUND');
      errorLogger.handleAndLogError(error);

      expect(errorLogger.getErrorStatistics().totalErrors).toBe(1);

      errorLogger.clearErrors();
      expect(errorLogger.getErrorStatistics().totalErrors).toBe(0);
    });
  });

  describe('全域函數', () => {
    it('應該能夠初始化全域錯誤日誌器', () => {
      const globalLogger = initializeErrorLogger(mockLogger);
      expect(globalLogger).toBeInstanceOf(ErrorLoggerIntegration);

      const sameLogger = getErrorLogger();
      expect(sameLogger).toBe(globalLogger);
    });

    it('應該能夠使用便利函數處理錯誤', () => {
      initializeErrorLogger(mockLogger);

      const error = new ValidationError('Test', '/test.epub', 'FILE_NOT_FOUND');
      const report = handleError(error, { context: 'test' });

      expect(report.error.type).toBe('VALIDATION');
    });

    it('應該能夠使用便利函數嘗試恢復', async () => {
      initializeErrorLogger(mockLogger);

      const error = new ConversionError(
        'Test',
        'TEXT_CONVERSION_FAILED',
        '測試'
      );
      const recovered = await attemptRecovery(error);

      expect(recovered).toBe(true);
    });

    it('應該能夠使用便利函數檢查阻塞錯誤', () => {
      initializeErrorLogger(mockLogger);

      expect(hasBlockingErrors()).toBe(false);

      const error = new ValidationError('Test', '/test.epub', 'CORRUPTED_EPUB');
      handleError(error);

      expect(hasBlockingErrors()).toBe(true);
    });

    it('應該能夠使用便利函數生成摘要', () => {
      initializeErrorLogger(mockLogger);

      const error = new ValidationError('Test', '/test.epub', 'FILE_NOT_FOUND');
      handleError(error);

      // 這個函數會輸出到 console，我們主要測試它不會拋出錯誤
      expect(() => generateErrorSummary()).not.toThrow();
    });
  });

  describe('錯誤恢復測試', () => {
    it('應該能夠從檔案系統錯誤中恢復', async () => {
      const fsError = new FileSystemError(
        'Write failed',
        'WRITE',
        '/test/output.txt'
      );

      const recovered = await errorLogger.attemptErrorRecovery(fsError);

      // 檔案系統錯誤的恢復取決於具體情況，這裡主要測試不會拋出異常
      expect(typeof recovered).toBe('boolean');
    });

    it('應該能夠處理恢復過程中的異常', async () => {
      // 建立一個會導致恢復失敗的錯誤
      const error = new ConversionError('Test', 'HTML_PARSING_ERROR');

      // 這應該不會拋出異常，即使恢復失敗
      const recovered = await errorLogger.attemptErrorRecovery(error);
      expect(typeof recovered).toBe('boolean');
    });
  });

  describe('批次處理場景', () => {
    it('應該能夠處理混合類型的錯誤', () => {
      const errors = [
        new ValidationError(
          'Validation error',
          '/file1.epub',
          'FILE_NOT_FOUND'
        ),
        new ConversionError('Conversion error', 'TEXT_CONVERSION_FAILED'),
        new FileSystemError('FS error', 'READ'),
        new Error('Unknown error'), // 非 EPUBConverterError
      ];

      const result = errorLogger.handleBatchErrors(errors);

      expect(result.reports).toHaveLength(4);
      expect(result.summary).toContain('處理了 4 個錯誤');

      // 檢查是否正確處理了未知錯誤
      const unknownErrorReport = result.reports.find(
        r => r.error.type === 'UNKNOWN'
      );
      expect(unknownErrorReport).toBeDefined();
    });

    it('應該能夠生成詳細的批次摘要', () => {
      const errors = [
        new ValidationError('Error 1', '/file1.epub', 'CORRUPTED_EPUB'), // HIGH
        new ValidationError('Error 2', '/file2.epub', 'FILE_TOO_LARGE'), // MEDIUM
        new ConversionError('Error 3', 'SPECIAL_CHARACTER_ERROR'), // LOW
        new ConversionError('Error 4', 'SPECIAL_CHARACTER_ERROR'), // LOW
      ];

      const result = errorLogger.handleBatchErrors(errors);

      expect(result.summary).toContain('HIGH: 1');
      expect(result.summary).toContain('MEDIUM: 1');
      expect(result.summary).toContain('LOW: 2');
      expect(result.summary).toContain('嚴重程度分布:');
    });
  });
});
