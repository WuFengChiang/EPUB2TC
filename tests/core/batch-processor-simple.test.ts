/**
 * 批次處理器簡化測試
 */

import {
  BatchProcessor,
  BatchProcessingOptions,
} from '../../src/core/batch-processor';
import { ConversionResult } from '../../src/models/conversion';

// 簡單的mock實作
jest.mock('../../src/core/epub-processor', () => ({
  EPUBProcessor: jest.fn().mockImplementation(() => ({
    processFile: jest.fn(),
  })),
}));

jest.mock('../../src/utils/file-utils', () => ({
  FileUtils: {
    resolvePath: jest.fn((path: string) => path),
    isEpubFile: jest.fn(() => true),
    validateInputFile: jest.fn(() =>
      Promise.resolve({
        valid: true,
        errors: [],
        warnings: [],
      })
    ),
    generateOutputPath: jest.fn(async (input: string) =>
      input.replace('.epub', '_tc.epub')
    ),
    fileExists: jest.fn(() => Promise.resolve(false)),
    ensureDirectory: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('../../src/utils/progress', () => ({
  ProgressTracker: jest.fn().mockImplementation(() => ({
    initBatchProgress: jest.fn(),
    addFileToProgress: jest.fn(),
    updateFileProgress: jest.fn(),
    completeFileProgress: jest.fn(),
    updateBatchProgress: jest.fn(),
    completeBatchProgress: jest.fn(),
    stopAll: jest.fn(),
  })),
}));

jest.mock('../../src/utils/logger', () => ({
  Logger: jest.fn().mockImplementation(() => ({
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

jest.mock('fs/promises', () => ({
  stat: jest.fn(),
  readdir: jest.fn(),
}));

describe('BatchProcessor - Simple Tests', () => {
  let batchProcessor: BatchProcessor;
  let mockEpubProcessor: {
    processFile: jest.MockedFunction<any>;
  };

  beforeEach(async () => {
    // 重置所有mock
    jest.clearAllMocks();

    // 建立批次處理器實例
    batchProcessor = new BatchProcessor();

    // 取得mock的EPUBProcessor
    const { EPUBProcessor } = await import('../../src/core/epub-processor');
    mockEpubProcessor = new EPUBProcessor();

    // 替換處理器實例
    (batchProcessor as any).epubProcessor = mockEpubProcessor;
  });

  afterEach(() => {
    batchProcessor.stop();
  });

  describe('constructor', () => {
    it('should create instance with default options', () => {
      const processor = new BatchProcessor();
      const options = processor.getOptions();

      expect(options.concurrency).toBe(3);
      expect(options.continueOnError).toBe(true);
      expect(options.overwrite).toBe(false);
      expect(options.suffix).toBe('_tc');
    });

    it('should create instance with custom options', () => {
      const customOptions: BatchProcessingOptions = {
        concurrency: 5,
        overwrite: true,
        suffix: '_converted',
      };

      const processor = new BatchProcessor(customOptions);
      const options = processor.getOptions();

      expect(options.concurrency).toBe(5);
      expect(options.overwrite).toBe(true);
      expect(options.suffix).toBe('_converted');
    });
  });

  describe('processBatch', () => {
    it('should process empty input array', async () => {
      const result = await batchProcessor.processBatch([]);

      expect(result.totalFiles).toBe(0);
      expect(result.successfulFiles).toBe(0);
      expect(result.failedFiles).toBe(0);
      expect(result.results).toHaveLength(0);
    });

    it('should handle basic batch processing flow', async () => {
      // Mock file system operations
      const fs = await import('fs/promises');
      (fs.stat as jest.MockedFunction<any>).mockResolvedValue({
        isFile: (): boolean => true,
        isDirectory: (): boolean => false,
      });

      // Mock successful conversion
      const mockResult: ConversionResult = {
        success: true,
        inputPath: 'test.epub',
        outputPath: 'test_tc.epub',
        stats: {
          totalCharacters: 1000,
          convertedCharacters: 800,
          conversionRate: 0.8,
          processingTime: 5000,
          filesProcessed: 5,
          htmlFilesProcessed: 3,
          filesSkipped: 0,
        },
        errors: [],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      };

      mockEpubProcessor.processFile.mockResolvedValue(mockResult);

      const result = await batchProcessor.processBatch(['test.epub']);

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(1);
      expect(result.failedFiles).toBe(0);
      expect(result.results).toHaveLength(1);
      expect(result.results[0]).toEqual(mockResult);
    });
  });

  describe('batch summary', () => {
    it('should generate summary report string', () => {
      const mockResult = {
        totalFiles: 2,
        successfulFiles: 1,
        failedFiles: 1,
        skippedFiles: 0,
        results: [],
        summary: {
          totalProcessingTime: 5000,
          totalCharactersConverted: 1000,
          averageConversionRate: 0.75,
          totalFilesProcessed: 5,
          totalErrors: 1,
          totalWarnings: 2,
          processingSpeed: 200,
        },
        startTime: new Date(),
        endTime: new Date(),
      };

      const report = batchProcessor.getBatchSummaryReport(mockResult);

      expect(report).toContain('批次處理完成');
      expect(report).toContain('1/2 檔案成功 (50.0%)');
      expect(report).toContain('成功: 1 個檔案');
      expect(report).toContain('失敗: 1 個檔案');
      expect(report).toContain('總轉換字符: 1,000 個');
      expect(report).toContain('平均轉換率: 75.0%');
      expect(report).toContain('處理速度: 200 字符/秒');
      expect(report).toContain('總錯誤: 1 個');
      expect(report).toContain('總警告: 2 個');
    });
  });

  describe('options management', () => {
    it('should update options correctly', () => {
      const newOptions: Partial<BatchProcessingOptions> = {
        concurrency: 5,
        verbose: true,
      };

      batchProcessor.updateOptions(newOptions);
      const options = batchProcessor.getOptions();

      expect(options.concurrency).toBe(5);
      expect(options.verbose).toBe(true);
      expect(options.overwrite).toBe(false); // Should keep existing values
    });
  });
});
