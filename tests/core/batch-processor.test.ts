/**
 * 批次處理器測試
 */

import {
  BatchProcessor,
  BatchProcessingOptions,
} from '../../src/core/batch-processor';
import { FileUtils } from '../../src/utils/file-utils';
import { BatchResult, ConversionResult } from '../../src/models/conversion';
import * as fs from 'fs/promises';
import * as path from 'path';
import { jest } from '@jest/globals';

// Mock dependencies
jest.mock('../../src/core/epub-processor');
jest.mock('../../src/utils/file-utils');
jest.mock('../../src/utils/progress');
jest.mock('../../src/utils/logger');

const mockFileUtils = FileUtils as jest.Mocked<typeof FileUtils>;

describe('BatchProcessor', () => {
  let batchProcessor: BatchProcessor;
  let mockEpubProcessor: {
    processFile: jest.MockedFunction<any>;
  };

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create batch processor instance
    batchProcessor = new BatchProcessor();

    // Mock EPUBProcessor
    mockEpubProcessor = {
      processFile: jest.fn(),
    };

    // Replace the processor instance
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
    let statSpy: jest.SpyInstance;
    let readdirSpy: jest.SpyInstance;

    beforeEach(() => {
      // Mock file system operations
      statSpy = jest.spyOn(fs, 'stat').mockImplementation(async filePath => {
        const pathStr = filePath.toString();
        if (pathStr.includes('directory')) {
          return {
            isFile: (): boolean => false,
            isDirectory: (): boolean => true,
          } as any;
        }
        return {
          isFile: (): boolean => true,
          isDirectory: (): boolean => false,
        } as any;
      });

      readdirSpy = jest.spyOn(fs, 'readdir').mockResolvedValue([]);

      // Mock FileUtils
      mockFileUtils.resolvePath.mockImplementation(path => path);
      mockFileUtils.isEpubFile.mockReturnValue(true);
      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
      });
      mockFileUtils.generateOutputPath.mockImplementation(input =>
        input.replace('.epub', '_tc.epub')
      );
      mockFileUtils.fileExists.mockResolvedValue(false);
    });

    afterEach(() => {
      statSpy?.mockRestore();
      readdirSpy?.mockRestore();
    });

    it('should process empty input array', async () => {
      const result = await batchProcessor.processBatch([]);

      expect(result.totalFiles).toBe(0);
      expect(result.successfulFiles).toBe(0);
      expect(result.failedFiles).toBe(0);
      expect(result.results).toHaveLength(0);
    });

    it('should process single EPUB file successfully', async () => {
      const inputFile = 'test.epub';
      const mockResult: ConversionResult = {
        success: true,
        inputPath: inputFile,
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

      const result = await batchProcessor.processBatch([inputFile]);

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(1);
      expect(result.failedFiles).toBe(0);
      expect(result.results).toHaveLength(1);
      expect(result.results[0]).toEqual(mockResult);
      expect(mockEpubProcessor.processFile).toHaveBeenCalledWith(
        inputFile,
        'test_tc.epub'
      );
    });

    it('should handle processing failure', async () => {
      const inputFile = 'test.epub';
      const mockResult: ConversionResult = {
        success: false,
        inputPath: inputFile,
        outputPath: 'test_tc.epub',
        stats: {
          totalCharacters: 0,
          convertedCharacters: 0,
          conversionRate: 0,
          processingTime: 1000,
          filesProcessed: 0,
          htmlFilesProcessed: 0,
          filesSkipped: 0,
        },
        errors: [
          {
            type: 'VALIDATION',
            message: 'Invalid EPUB file',
            timestamp: new Date(),
          },
        ],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      };

      mockEpubProcessor.processFile.mockResolvedValue(mockResult);

      const result = await batchProcessor.processBatch([inputFile]);

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(0);
      expect(result.failedFiles).toBe(1);
      expect(result.results[0]?.success).toBe(false);
    });

    it('should process multiple files with concurrency', async () => {
      const inputFiles = ['test1.epub', 'test2.epub', 'test3.epub'];
      const mockResults: ConversionResult[] = inputFiles.map((file, index) => ({
        success: true,
        inputPath: file,
        outputPath: file.replace('.epub', '_tc.epub'),
        stats: {
          totalCharacters: 1000 * (index + 1),
          convertedCharacters: 800 * (index + 1),
          conversionRate: 0.8,
          processingTime: 2000,
          filesProcessed: 5,
          htmlFilesProcessed: 3,
          filesSkipped: 0,
        },
        errors: [],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      }));

      mockEpubProcessor.processFile
        .mockResolvedValueOnce(mockResults[0])
        .mockResolvedValueOnce(mockResults[1])
        .mockResolvedValueOnce(mockResults[2]);

      const result = await batchProcessor.processBatch(inputFiles, {
        concurrency: 2,
      });

      expect(result.totalFiles).toBe(3);
      expect(result.successfulFiles).toBe(3);
      expect(result.failedFiles).toBe(0);
      expect(mockEpubProcessor.processFile).toHaveBeenCalledTimes(3);
    });

    it('should skip existing files when overwrite is false', async () => {
      const inputFile = 'test.epub';

      mockFileUtils.fileExists.mockResolvedValue(true);

      const result = await batchProcessor.processBatch([inputFile], {
        overwrite: false,
      });

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(0);
      expect(result.skippedFiles).toBe(1);
      expect(result.results[0]?.stats.filesSkipped).toBe(1);
      expect(mockEpubProcessor.processFile).not.toHaveBeenCalled();
    });

    it('should use custom output directory', async () => {
      const inputFile = 'test.epub';
      const outputDir = '/custom/output';
      const expectedOutput = path.join(outputDir, 'test_tc.epub');

      mockFileUtils.generateOutputPath.mockReturnValue(expectedOutput);
      mockFileUtils.ensureDirectory.mockResolvedValue();

      const mockResult: ConversionResult = {
        success: true,
        inputPath: inputFile,
        outputPath: expectedOutput,
        stats: {
          totalCharacters: 1000,
          convertedCharacters: 800,
          conversionRate: 0.8,
          processingTime: 2000,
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

      await batchProcessor.processBatch([inputFile], {
        outputDir,
      });

      expect(mockFileUtils.ensureDirectory).toHaveBeenCalledWith(outputDir);
      expect(mockEpubProcessor.processFile).toHaveBeenCalledWith(
        inputFile,
        expectedOutput
      );
    });
  });

  describe('directory scanning', () => {
    let statSpy: jest.SpyInstance;

    beforeEach(() => {
      statSpy = jest.spyOn(fs, 'stat').mockImplementation(async filePath => {
        const pathStr = filePath.toString();
        if (pathStr.includes('directory')) {
          return {
            isFile: (): boolean => false,
            isDirectory: (): boolean => true,
          } as any;
        }
        return {
          isFile: (): boolean => true,
          isDirectory: (): boolean => false,
        } as any;
      });

      mockFileUtils.resolvePath.mockImplementation(path => path);
    });

    afterEach(() => {
      statSpy?.mockRestore();
    });

    it('should scan directory for EPUB files', async () => {
      const directoryPath = 'test-directory';
      const mockFiles = [
        {
          name: 'book1.epub',
          isFile: (): boolean => true,
          isDirectory: (): boolean => false,
        },
        {
          name: 'book2.epub',
          isFile: (): boolean => true,
          isDirectory: (): boolean => false,
        },
        {
          name: 'readme.txt',
          isFile: (): boolean => true,
          isDirectory: (): boolean => false,
        },
        {
          name: 'subdirectory',
          isFile: (): boolean => false,
          isDirectory: (): boolean => true,
        },
      ];

      jest
        .spyOn(fs, 'readdir')
        .mockResolvedValueOnce(mockFiles as any)
        .mockResolvedValueOnce([
          {
            name: 'book3.epub',
            isFile: (): boolean => true,
            isDirectory: (): boolean => false,
          },
        ] as any);

      mockFileUtils.isEpubFile
        .mockReturnValueOnce(true) // book1.epub
        .mockReturnValueOnce(true) // book2.epub
        .mockReturnValueOnce(false) // readme.txt
        .mockReturnValueOnce(true); // book3.epub

      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
      });

      const mockResult: ConversionResult = {
        success: true,
        inputPath: '',
        outputPath: '',
        stats: {
          totalCharacters: 1000,
          convertedCharacters: 800,
          conversionRate: 0.8,
          processingTime: 2000,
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

      const result = await batchProcessor.processBatch([directoryPath]);

      expect(result.totalFiles).toBe(3); // book1.epub, book2.epub, book3.epub
      expect(fs.readdir).toHaveBeenCalledTimes(2); // main directory + subdirectory
    });
  });

  describe('batch summary', () => {
    it('should generate correct batch summary', async () => {
      const inputFiles = ['test1.epub', 'test2.epub'];
      const mockResults: ConversionResult[] = [
        {
          success: true,
          inputPath: 'test1.epub',
          outputPath: 'test1_tc.epub',
          stats: {
            totalCharacters: 1000,
            convertedCharacters: 800,
            conversionRate: 0.8,
            processingTime: 2000,
            filesProcessed: 5,
            htmlFilesProcessed: 3,
            filesSkipped: 0,
          },
          errors: [],
          warnings: ['Warning 1'],
          startTime: new Date(),
          endTime: new Date(),
        },
        {
          success: true,
          inputPath: 'test2.epub',
          outputPath: 'test2_tc.epub',
          stats: {
            totalCharacters: 2000,
            convertedCharacters: 1600,
            conversionRate: 0.8,
            processingTime: 3000,
            filesProcessed: 8,
            htmlFilesProcessed: 5,
            filesSkipped: 0,
          },
          errors: [],
          warnings: [],
          startTime: new Date(),
          endTime: new Date(),
        },
      ];

      mockEpubProcessor.processFile
        .mockResolvedValueOnce(mockResults[0])
        .mockResolvedValueOnce(mockResults[1]);

      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
      });

      const result = await batchProcessor.processBatch(inputFiles);

      expect(result.summary.totalCharactersConverted).toBe(2400); // 800 + 1600
      expect(result.summary.averageConversionRate).toBe(0.8);
      expect(result.summary.totalFilesProcessed).toBe(13); // 5 + 8
      expect(result.summary.totalWarnings).toBe(1);
      expect(result.summary.totalErrors).toBe(0);
    });

    it('should generate summary report string', async () => {
      const mockResult: BatchResult = {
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

  describe('error handling', () => {
    it('should handle file validation errors', async () => {
      const inputFile = 'invalid.epub';

      // 確保檔案會被收集到
      mockFileUtils.isEpubFile.mockReturnValue(true);

      // 但驗證會失敗
      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: false,
        errors: ['File does not exist'],
        warnings: [],
      });

      const result = await batchProcessor.processBatch([inputFile]);

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(0);
      expect(result.failedFiles).toBe(1);
      expect(result.results[0]?.success).toBe(false);
      expect(result.results[0]?.errors).toHaveLength(1);
      expect(mockEpubProcessor.processFile).not.toHaveBeenCalled();
    });

    it('should handle processing exceptions', async () => {
      const inputFile = 'test.epub';

      // 確保檔案會被收集到
      mockFileUtils.isEpubFile.mockReturnValue(true);
      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
      });

      mockEpubProcessor.processFile.mockRejectedValue(
        new Error('Processing failed')
      );

      const result = await batchProcessor.processBatch([inputFile]);

      expect(result.totalFiles).toBe(1);
      expect(result.successfulFiles).toBe(0);
      expect(result.failedFiles).toBe(1);
      expect(result.results[0]?.success).toBe(false);
      expect(result.results[0]?.errors[0]?.message).toContain(
        'Processing failed'
      );
    });

    it('should continue processing other files when one fails', async () => {
      const inputFiles = ['test1.epub', 'test2.epub'];

      // 確保檔案會被收集到
      mockFileUtils.isEpubFile.mockReturnValue(true);
      mockFileUtils.validateInputFile.mockResolvedValue({
        valid: true,
        errors: [],
        warnings: [],
      });

      const successResult: ConversionResult = {
        success: true,
        inputPath: 'test2.epub',
        outputPath: 'test2_tc.epub',
        stats: {
          totalCharacters: 1000,
          convertedCharacters: 800,
          conversionRate: 0.8,
          processingTime: 2000,
          filesProcessed: 5,
          htmlFilesProcessed: 3,
          filesSkipped: 0,
        },
        errors: [],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      };

      mockEpubProcessor.processFile
        .mockRejectedValueOnce(new Error('First file failed'))
        .mockResolvedValueOnce(successResult);

      const result = await batchProcessor.processBatch(inputFiles, {
        continueOnError: true,
      });

      expect(result.totalFiles).toBe(2);
      expect(result.successfulFiles).toBe(1);
      expect(result.failedFiles).toBe(1);
      expect(mockEpubProcessor.processFile).toHaveBeenCalledTimes(2);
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
