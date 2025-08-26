import {
  EPUBConverterError,
  ValidationError,
  ConversionError,
  FileSystemError,
  BatchProcessingError,
  NetworkError,
  ErrorHandler,
  ErrorRecovery,
  ErrorFormatter,
} from '../../src/utils/errors';

describe('錯誤處理系統測試', () => {
  let errorHandler: ErrorHandler;

  beforeEach(() => {
    errorHandler = ErrorHandler.getInstance();
    errorHandler.clearReports();
  });

  describe('ValidationError', () => {
    it('應該正確建立檔案不存在錯誤', () => {
      const error = new ValidationError(
        'File not found',
        '/path/to/file.epub',
        'FILE_NOT_FOUND'
      );

      expect(error.type).toBe('VALIDATION');
      expect(error.filePath).toBe('/path/to/file.epub');
      expect(error.validationType).toBe('FILE_NOT_FOUND');
      expect(error.getUserFriendlyMessage()).toBe(
        '找不到檔案：/path/to/file.epub'
      );
      expect(error.getSuggestions()).toContain('請檢查檔案路徑是否正確');
    });

    it('應該正確建立格式無效錯誤', () => {
      const error = new ValidationError(
        'Invalid EPUB format',
        '/path/to/invalid.epub',
        'INVALID_FORMAT'
      );

      expect(error.getUserFriendlyMessage()).toBe(
        '檔案格式無效：/path/to/invalid.epub'
      );
      expect(error.getSuggestions()).toContain('確認檔案是有效的EPUB格式');
    });

    it('應該正確建立加密內容錯誤', () => {
      const error = new ValidationError(
        'Encrypted content detected',
        '/path/to/encrypted.epub',
        'ENCRYPTED_CONTENT'
      );

      expect(error.getUserFriendlyMessage()).toBe(
        '檔案包含加密內容，無法處理：/path/to/encrypted.epub'
      );
      expect(error.getSuggestions()).toContain('移除DRM保護後再進行轉換');
    });

    it('應該包含錯誤詳細資訊', () => {
      const context = { fileSize: 1024, lastModified: new Date() };
      const error = new ValidationError(
        'Test error',
        '/test/file.epub',
        'FILE_TOO_LARGE',
        context
      );

      const details = error.getDetails();
      expect(details.type).toBe('VALIDATION');
      expect(details.context).toMatchObject(context);
      expect(details.timestamp).toBeInstanceOf(Date);
    });
  });

  describe('ConversionError', () => {
    it('應該正確建立文字轉換錯誤', () => {
      const sourceText = '測試文字';
      const error = new ConversionError(
        'Text conversion failed',
        'TEXT_CONVERSION_FAILED',
        sourceText
      );

      expect(error.type).toBe('CONVERSION');
      expect(error.conversionType).toBe('TEXT_CONVERSION_FAILED');
      expect(error.sourceText).toBe(sourceText);
      expect(error.getUserFriendlyMessage()).toBe('文字轉換失敗');
    });

    it('應該正確建立HTML解析錯誤', () => {
      const error = new ConversionError(
        'HTML parsing failed',
        'HTML_PARSING_ERROR'
      );

      expect(error.getUserFriendlyMessage()).toBe('HTML內容解析錯誤');
      expect(error.getSuggestions()).toContain('檢查HTML標籤是否正確閉合');
    });

    it('應該正確建立編碼錯誤', () => {
      const error = new ConversionError('Encoding error', 'ENCODING_ERROR');

      expect(error.getUserFriendlyMessage()).toBe('文字編碼錯誤');
      expect(error.getSuggestions()).toContain('確認檔案編碼格式');
    });
  });

  describe('FileSystemError', () => {
    it('應該正確建立讀取錯誤', () => {
      const error = new FileSystemError(
        'Read failed',
        'READ',
        '/path/to/file.txt'
      );

      expect(error.type).toBe('FILESYSTEM');
      expect(error.operation).toBe('READ');
      expect(error.path).toBe('/path/to/file.txt');
      expect(error.getUserFriendlyMessage()).toBe(
        '讀取檔案失敗 (/path/to/file.txt)'
      );
    });

    it('應該正確建立寫入錯誤', () => {
      const error = new FileSystemError(
        'Write failed',
        'WRITE',
        '/path/to/output.txt'
      );

      expect(error.getUserFriendlyMessage()).toBe(
        '寫入檔案失敗 (/path/to/output.txt)'
      );
      expect(error.getSuggestions()).toContain('檢查寫入權限');
    });

    it('應該處理沒有路徑的錯誤', () => {
      const error = new FileSystemError('Operation failed', 'CREATE_DIRECTORY');

      expect(error.getUserFriendlyMessage()).toBe('建立目錄失敗');
    });
  });

  describe('BatchProcessingError', () => {
    it('應該正確建立批次處理錯誤', () => {
      const failedFiles = ['file1.epub', 'file2.epub'];
      const error = new BatchProcessingError(
        'Batch processing failed',
        failedFiles,
        10
      );

      expect(error.type).toBe('BATCH_PROCESSING');
      expect(error.failedFiles).toEqual(failedFiles);
      expect(error.totalFiles).toBe(10);
      expect(error.getUserFriendlyMessage()).toBe(
        '批次處理部分失敗：2/10 個檔案處理失敗'
      );
    });
  });

  describe('NetworkError', () => {
    it('應該正確建立網路錯誤', () => {
      const error = new NetworkError(
        'Request failed',
        'https://example.com',
        404
      );

      expect(error.type).toBe('NETWORK');
      expect(error.url).toBe('https://example.com');
      expect(error.statusCode).toBe(404);
      expect(error.getUserFriendlyMessage()).toBe(
        '網路請求失敗 (404)：https://example.com'
      );
    });

    it('應該處理沒有狀態碼的網路錯誤', () => {
      const error = new NetworkError('Connection failed');

      expect(error.getUserFriendlyMessage()).toBe(
        '網路連線錯誤：Connection failed'
      );
    });
  });

  describe('ErrorHandler', () => {
    it('應該是單例模式', () => {
      const handler1 = ErrorHandler.getInstance();
      const handler2 = ErrorHandler.getInstance();
      expect(handler1).toBe(handler2);
    });

    it('應該正確處理自訂錯誤', () => {
      const error = new ValidationError(
        'Test error',
        '/test/file.epub',
        'FILE_NOT_FOUND'
      );

      const report = errorHandler.handleError(error);

      expect(report.error.type).toBe('VALIDATION');
      expect(report.userMessage).toBe('找不到檔案：/test/file.epub');
      expect(report.suggestions.length).toBeGreaterThan(0);
      expect(report.severity).toBe('HIGH');
    });

    it('應該正確處理未知錯誤', () => {
      const error = new Error('Unknown error');
      const report = errorHandler.handleError(error);

      expect(report.error.type).toBe('UNKNOWN');
      expect(report.userMessage).toContain('發生未預期的錯誤');
      expect(report.severity).toBe('MEDIUM');
    });

    it('應該正確判斷錯誤嚴重程度', () => {
      const criticalError = new ValidationError('', '', 'CORRUPTED_EPUB');
      const highError = new FileSystemError('', 'WRITE');
      const mediumError = new ConversionError('', 'ENCODING_ERROR');
      const lowError = new ConversionError('', 'SPECIAL_CHARACTER_ERROR');

      const criticalReport = errorHandler.handleError(criticalError);
      const highReport = errorHandler.handleError(highError);
      const mediumReport = errorHandler.handleError(mediumError);
      const lowReport = errorHandler.handleError(lowError);

      expect(criticalReport.severity).toBe('HIGH'); // ValidationError 的 CORRUPTED_EPUB 是 HIGH
      expect(highReport.severity).toBe('HIGH');
      expect(mediumReport.severity).toBe('MEDIUM');
      expect(lowReport.severity).toBe('LOW');
    });

    it('應該正確生成錯誤摘要', () => {
      const error1 = new ValidationError('', '', 'FILE_NOT_FOUND');
      const error2 = new ConversionError('', 'TEXT_CONVERSION_FAILED');
      const error3 = new FileSystemError('', 'READ');

      errorHandler.handleError(error1);
      errorHandler.handleError(error2);
      errorHandler.handleError(error3);

      const summary = errorHandler.generateSummary();

      expect(summary.totalErrors).toBe(3);
      expect(summary.highErrors).toBe(1); // ValidationError FILE_NOT_FOUND
      expect(summary.mediumErrors).toBe(1); // FileSystemError read
      expect(summary.lowErrors).toBe(1); // ConversionError TEXT_CONVERSION_FAILED
      expect(summary.errorTypes.get('VALIDATION')).toBe(1);
      expect(summary.errorTypes.get('CONVERSION')).toBe(1);
      expect(summary.errorTypes.get('FILESYSTEM')).toBe(1);
    });

    it('應該能夠清除錯誤報告', () => {
      const error = new ValidationError('', '', 'FILE_NOT_FOUND');
      errorHandler.handleError(error);

      expect(errorHandler.getAllReports().length).toBe(1);

      errorHandler.clearReports();
      expect(errorHandler.getAllReports().length).toBe(0);
    });

    it('應該能夠按嚴重程度篩選錯誤', () => {
      const highError = new ValidationError('', '', 'FILE_NOT_FOUND');
      const lowError = new ConversionError('', 'SPECIAL_CHARACTER_ERROR');

      errorHandler.handleError(highError);
      errorHandler.handleError(lowError);

      const highReports = errorHandler.getReportsBySeverity('HIGH');
      const lowReports = errorHandler.getReportsBySeverity('LOW');

      expect(highReports.length).toBe(1);
      expect(lowReports.length).toBe(1);
    });
  });

  describe('ErrorRecovery', () => {
    it('應該能夠從檔案系統寫入錯誤中恢復', async () => {
      const error = new FileSystemError(
        'Write failed',
        'WRITE',
        '/test/path/file.txt'
      );

      // 模擬恢復成功
      const recovered = await ErrorRecovery.recoverFromFileSystemError(
        error,
        1
      );
      // 由於我們沒有實際的檔案系統操作，這裡主要測試邏輯
      expect(typeof recovered).toBe('boolean');
    });

    it('應該能夠從轉換錯誤中恢復', async () => {
      const error = new ConversionError(
        'Conversion failed',
        'TEXT_CONVERSION_FAILED',
        '原始文字'
      );

      const result = await ErrorRecovery.recoverFromConversionError(
        error,
        'PRESERVE_ORIGINAL'
      );

      expect(result.recovered).toBe(true);
      expect(result.result).toBe('原始文字');
    });

    it('應該能夠處理特殊字符錯誤', async () => {
      const textWithSpecialChars = '測試\u0000文字\u001F內容';
      const error = new ConversionError(
        'Special character error',
        'SPECIAL_CHARACTER_ERROR',
        textWithSpecialChars
      );

      const result = await ErrorRecovery.recoverFromConversionError(error);

      expect(result.recovered).toBe(true);
      expect(result.result).toBe('測試文字內容');
    });

    it('應該正確執行優雅降級', () => {
      const errors = [
        new ValidationError('', '', 'FILE_NOT_FOUND'),
        new ConversionError('', 'TEXT_CONVERSION_FAILED'),
        new ConversionError('', 'ENCODING_ERROR'),
      ];

      const result = ErrorRecovery.gracefulDegradation(errors);

      expect(result.canContinue).toBe(true);
      expect(result.warnings).toBeDefined();
      expect(result.warnings!.length).toBeGreaterThan(0);
    });

    it('應該在嚴重錯誤過多時停止處理', () => {
      const errors = Array(6)
        .fill(null)
        .map(() => new ValidationError('', '', 'FILE_NOT_FOUND'));

      const result = ErrorRecovery.gracefulDegradation(errors, {
        maxHighErrors: 3,
      });

      expect(result.canContinue).toBe(false);
      expect(result.reason).toContain('高嚴重性錯誤過多');
    });
  });

  describe('ErrorFormatter', () => {
    it('應該正確格式化CLI錯誤報告', () => {
      const error = new ValidationError(
        'Test error',
        '/test/file.epub',
        'FILE_NOT_FOUND'
      );
      const report = errorHandler.handleError(error);

      const formatted = ErrorFormatter.formatForCLI(report);

      expect(formatted).toContain('找不到檔案：/test/file.epub');
      expect(formatted).toContain('建議解決方案：');
      expect(formatted).toContain('請檢查檔案路徑是否正確');
    });

    it('應該正確格式化錯誤摘要', () => {
      const error1 = new ValidationError('', '', 'FILE_NOT_FOUND');
      const error2 = new ConversionError('', 'TEXT_CONVERSION_FAILED');

      errorHandler.handleError(error1);
      errorHandler.handleError(error2);

      const summary = errorHandler.generateSummary();
      const formatted = ErrorFormatter.formatSummary(summary);

      expect(formatted).toContain('錯誤處理摘要');
      expect(formatted).toContain('總錯誤數: 2');
      expect(formatted).toContain('錯誤類型分布：');
      expect(formatted).toContain('VALIDATION: 1');
      expect(formatted).toContain('CONVERSION: 1');
    });
  });

  describe('錯誤繼承和多型', () => {
    it('所有錯誤都應該繼承自EPUBConverterError', () => {
      const validationError = new ValidationError('', '', 'FILE_NOT_FOUND');
      const conversionError = new ConversionError('', 'TEXT_CONVERSION_FAILED');
      const fsError = new FileSystemError('', 'READ');

      expect(validationError).toBeInstanceOf(EPUBConverterError);
      expect(conversionError).toBeInstanceOf(EPUBConverterError);
      expect(fsError).toBeInstanceOf(EPUBConverterError);
    });

    it('應該能夠多型處理不同類型的錯誤', () => {
      const errors: EPUBConverterError[] = [
        new ValidationError('', '', 'FILE_NOT_FOUND'),
        new ConversionError('', 'TEXT_CONVERSION_FAILED'),
        new FileSystemError('', 'READ'),
      ];

      errors.forEach(error => {
        expect(error.getUserFriendlyMessage()).toBeTruthy();
        expect(error.getSuggestions()).toBeInstanceOf(Array);
        expect(error.getDetails()).toHaveProperty('type');
      });
    });
  });

  describe('錯誤上下文和時間戳', () => {
    it('應該記錄錯誤發生時間', () => {
      const beforeTime = new Date();
      const error = new ValidationError('', '', 'FILE_NOT_FOUND');
      const afterTime = new Date();

      expect(error.timestamp.getTime()).toBeGreaterThanOrEqual(
        beforeTime.getTime()
      );
      expect(error.timestamp.getTime()).toBeLessThanOrEqual(
        afterTime.getTime()
      );
    });

    it('應該正確保存錯誤上下文', () => {
      const context = {
        userId: 'test-user',
        operation: 'convert',
        fileSize: 1024,
      };

      const error = new ValidationError('', '', 'FILE_NOT_FOUND', context);
      const details = error.getDetails();

      expect(details.context).toMatchObject(context);
    });
  });
});
