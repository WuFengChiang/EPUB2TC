/**
 * 批次處理器核心
 * 負責多檔案EPUB轉換的批次處理功能
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { EPUBProcessor } from './epub-processor';
import { FileUtils } from '../utils/file-utils';
import { ProgressTracker } from '../utils/progress';
import { Logger } from '../utils/logger';
import {
  BatchResult,
  BatchSummary,
  ConversionResult,
  createConversionError,
} from '../models/conversion';
import { createChineseConverter } from './converter';

const logger = new Logger();

/**
 * 批次處理選項
 */
export interface BatchProcessingOptions {
  /** 輸出目錄 */
  outputDir?: string;
  /** 是否覆蓋現有檔案 */
  overwrite?: boolean;
  /** 是否顯示詳細資訊 */
  verbose?: boolean;
  /** 並行處理數量 */
  concurrency?: number;
  /** 是否跳過錯誤繼續處理 */
  continueOnError?: boolean;
  /** 檔案名稱後綴 */
  suffix?: string;
}

/**
 * 預設批次處理選項
 */
const DEFAULT_BATCH_OPTIONS: Required<BatchProcessingOptions> = {
  outputDir: '',
  overwrite: false,
  verbose: false,
  concurrency: 3,
  continueOnError: true,
  suffix: '_tc',
};

/**
 * 批次處理器類別
 */
export class BatchProcessor {
  private epubProcessor: EPUBProcessor;
  private progressTracker: ProgressTracker;
  private options: Required<BatchProcessingOptions>;

  constructor(options: BatchProcessingOptions = {}) {
    this.epubProcessor = new EPUBProcessor();
    this.progressTracker = new ProgressTracker();
    this.options = { ...DEFAULT_BATCH_OPTIONS, ...options };
  }

  /**
   * 批次處理多個EPUB檔案
   */
  async processBatch(
    inputs: string[],
    options: BatchProcessingOptions = {}
  ): Promise<BatchResult> {
    const startTime = new Date();
    const processingOptions = { ...this.options, ...options };

    logger.info(`開始批次處理 ${inputs.length} 個輸入項目`);

    // 初始化結果物件
    const result: BatchResult = {
      totalFiles: 0,
      successfulFiles: 0,
      failedFiles: 0,
      skippedFiles: 0,
      results: [],
      summary: this.createEmptyBatchSummary(),
      startTime,
      endTime: new Date(),
    };

    try {
      // 步驟1: 掃描並收集所有EPUB檔案
      logger.debug('掃描輸入項目以收集EPUB檔案...');
      const epubFiles = await this.collectEpubFiles(inputs);

      if (epubFiles.length === 0) {
        logger.warn('未找到任何EPUB檔案');
        result.endTime = new Date();
        return result;
      }

      result.totalFiles = epubFiles.length;
      logger.info(`找到 ${epubFiles.length} 個EPUB檔案待處理`);

      // 步驟2: 初始化進度追蹤
      this.progressTracker.initBatchProgress(epubFiles.length);

      // 為每個檔案添加進度條
      for (const filePath of epubFiles) {
        const filename = path.basename(filePath);
        this.progressTracker.addFileToProgress(filename, 100);
      }

      // 步驟3: 批次處理檔案
      const processingResults = await this.processFilesInBatches(
        epubFiles,
        processingOptions
      );

      result.results = processingResults;

      // 步驟4: 統計結果
      this.calculateBatchStatistics(result);

      // 步驟5: 生成摘要報告
      result.summary = this.generateBatchSummary(result);
      result.endTime = new Date();

      // 完成進度追蹤
      this.progressTracker.completeBatchProgress(
        `處理完成: ${result.successfulFiles}/${result.totalFiles} 成功`
      );

      logger.info(
        `批次處理完成: ${result.successfulFiles}/${result.totalFiles} 檔案成功處理`
      );

      // 記錄詳細摘要
      this.logBatchSummary(result);

      return result;
    } catch (error) {
      logger.error('批次處理過程中發生錯誤', error);

      // 停止進度追蹤
      this.progressTracker.stopAll();

      result.endTime = new Date();
      return result;
    }
  }

  /**
   * 收集所有EPUB檔案
   */
  private async collectEpubFiles(inputs: string[]): Promise<string[]> {
    const epubFiles: string[] = [];
    const processedPaths = new Set<string>();

    for (const input of inputs) {
      try {
        const resolvedPath = FileUtils.resolvePath(input);

        // 避免重複處理相同路徑
        if (processedPaths.has(resolvedPath)) {
          continue;
        }
        processedPaths.add(resolvedPath);

        const stats = await fs.stat(resolvedPath);

        if (stats.isFile()) {
          // 單一檔案
          if (FileUtils.isEpubFile(resolvedPath)) {
            epubFiles.push(resolvedPath);
            logger.debug(`添加EPUB檔案: ${resolvedPath}`);
          } else {
            logger.warn(`跳過非EPUB檔案: ${resolvedPath}`);
          }
        } else if (stats.isDirectory()) {
          // 目錄掃描
          const dirFiles = await this.scanDirectory(resolvedPath);
          epubFiles.push(...dirFiles);
          logger.debug(
            `從目錄 ${resolvedPath} 找到 ${dirFiles.length} 個EPUB檔案`
          );
        }
      } catch (error) {
        logger.warn(
          `無法處理輸入項目 ${input}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    // 去重並排序
    const uniqueFiles = Array.from(new Set(epubFiles)).sort();
    logger.info(`總共收集到 ${uniqueFiles.length} 個唯一的EPUB檔案`);

    return uniqueFiles;
  }

  /**
   * 掃描目錄尋找EPUB檔案
   */
  private async scanDirectory(dirPath: string): Promise<string[]> {
    const epubFiles: string[] = [];

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isFile() && FileUtils.isEpubFile(fullPath)) {
          epubFiles.push(fullPath);
        } else if (entry.isDirectory()) {
          // 遞歸掃描子目錄
          const subDirFiles = await this.scanDirectory(fullPath);
          epubFiles.push(...subDirFiles);
        }
      }
    } catch (error) {
      logger.warn(
        `掃描目錄失敗 ${dirPath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    return epubFiles;
  }

  /**
   * 分批處理檔案
   */
  private async processFilesInBatches(
    files: string[],
    options: Required<BatchProcessingOptions>
  ): Promise<ConversionResult[]> {
    const results: ConversionResult[] = [];
    const { concurrency } = options;

    // 將檔案分組進行並行處理
    for (let i = 0; i < files.length; i += concurrency) {
      const batch = files.slice(i, i + concurrency);

      logger.debug(
        `處理批次 ${Math.floor(i / concurrency) + 1}/${Math.ceil(files.length / concurrency)}: ${batch.length} 個檔案`
      );

      // 並行處理當前批次
      const batchPromises = batch.map(filePath =>
        this.processSingleFile(filePath, options)
      );

      const batchResults = await Promise.allSettled(batchPromises);

      // 處理批次結果
      for (let j = 0; j < batchResults.length; j++) {
        const result = batchResults[j];
        const filePath = batch[j];

        if (!filePath) continue;

        const filename = path.basename(filePath);

        if (result && result.status === 'fulfilled') {
          results.push(result.value);

          if (result.value.success) {
            this.progressTracker.completeFileProgress(filename, '完成');
            logger.info(`檔案處理成功: ${filename}`);
          } else {
            this.progressTracker.completeFileProgress(filename, '失敗');
            logger.error(`檔案處理失敗: ${filename}`);
          }
        } else if (result && result.status === 'rejected') {
          // 處理Promise被拒絕的情況
          const errorResult = this.createErrorResult(filePath, result.reason);
          results.push(errorResult);

          this.progressTracker.completeFileProgress(filename, '錯誤');
          logger.error(`檔案處理發生異常: ${filename}`, result.reason);
        }

        // 更新整體進度
        this.progressTracker.updateBatchProgress(
          results.length,
          `已處理 ${results.length}/${files.length} 個檔案`
        );
      }

      // 如果不是最後一批，稍作延遲避免系統負載過高
      if (i + concurrency < files.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return results;
  }

  /**
   * 處理單一檔案
   */
  private async processSingleFile(
    filePath: string,
    options: Required<BatchProcessingOptions>
  ): Promise<ConversionResult> {
    const filename = path.basename(filePath);

    try {
      // 更新檔案進度
      this.progressTracker.updateFileProgress(filename, 10, '驗證檔案...');

      // 驗證輸入檔案
      const validation = await FileUtils.validateInputFile(filePath);
      if (!validation.valid) {
        const errorResult = this.createErrorResult(
          filePath,
          new Error(`檔案驗證失敗: ${validation.errors.join(', ')}`)
        );
        return errorResult;
      }

      this.progressTracker.updateFileProgress(filename, 20, '準備輸出路徑...');

      // 準備輸出路徑
      const outputPath = await this.prepareOutputPath(filePath, options);

      // 檢查是否需要跳過（檔案已存在且不覆蓋）
      if (!options.overwrite && (await FileUtils.fileExists(outputPath))) {
        logger.info(`跳過已存在的檔案: ${outputPath}`);

        const skipResult: ConversionResult = {
          success: false,
          inputPath: filePath,
          outputPath,
          stats: {
            totalCharacters: 0,
            convertedCharacters: 0,
            conversionRate: 0,
            processingTime: 0,
            filesProcessed: 0,
            htmlFilesProcessed: 0,
            filesSkipped: 1,
          },
          errors: [],
          warnings: [`檔案已存在，已跳過: ${outputPath}`],
          startTime: new Date(),
          endTime: new Date(),
        };

        return skipResult;
      }

      this.progressTracker.updateFileProgress(filename, 30, '開始轉換...');

      // 執行轉換
      const result = await this.epubProcessor.processFile(filePath, outputPath);

      // 根據轉換進度更新進度條
      if (result.success) {
        this.progressTracker.updateFileProgress(filename, 100, '轉換完成');
      } else {
        this.progressTracker.updateFileProgress(filename, 100, '轉換失敗');
      }

      return result;
    } catch (error) {
      logger.error(`處理檔案時發生異常: ${filePath}`, error);
      return this.createErrorResult(filePath, error);
    }
  }

  /**
   * 準備輸出路徑
   */
  private async prepareOutputPath(
    inputPath: string,
    options: Required<BatchProcessingOptions>
  ): Promise<string> {
    let outputPath: string;

    if (options.outputDir) {
      // 使用指定的輸出目錄
      const filename = path.basename(inputPath);
      const nameWithoutExt = FileUtils.getFileNameWithoutExtension(filename);
      const ext = FileUtils.getFileExtension(filename);

      // 將檔案名稱轉換為繁體中文
      let convertedName = nameWithoutExt;
      try {
        const converter = createChineseConverter();
        const conversionResult = await converter.convertText(nameWithoutExt);
        convertedName = conversionResult.convertedText;
      } catch (error) {
        // 如果轉換失敗，使用原始檔案名稱
        logger.warn(
          `檔案名稱轉換失敗，使用原始名稱: ${error instanceof Error ? error.message : String(error)}`
        );
      }

      const outputFilename = `${convertedName}${options.suffix}${ext}`;

      outputPath = path.join(options.outputDir, outputFilename);

      // 確保輸出目錄存在
      await FileUtils.ensureDirectory(options.outputDir);
    } else {
      // 使用預設的輸出路徑生成邏輯
      outputPath = await FileUtils.generateOutputPath(
        inputPath,
        undefined,
        options.suffix
      );
    }

    return outputPath;
  }

  /**
   * 建立錯誤結果
   */
  private createErrorResult(
    filePath: string,
    error: unknown
  ): ConversionResult {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
      success: false,
      inputPath: filePath,
      outputPath: '',
      stats: {
        totalCharacters: 0,
        convertedCharacters: 0,
        conversionRate: 0,
        processingTime: 0,
        filesProcessed: 0,
        htmlFilesProcessed: 0,
        filesSkipped: 0,
      },
      errors: [createConversionError('UNKNOWN', errorMessage, filePath)],
      warnings: [],
      startTime: new Date(),
      endTime: new Date(),
    };
  }

  /**
   * 計算批次統計資訊
   */
  private calculateBatchStatistics(result: BatchResult): void {
    result.successfulFiles = result.results.filter(r => r.success).length;
    result.failedFiles = result.results.filter(
      r => !r.success && r.errors.length > 0
    ).length;
    result.skippedFiles = result.results.filter(
      r => !r.success && r.stats.filesSkipped > 0
    ).length;
  }

  /**
   * 生成批次摘要
   */
  private generateBatchSummary(result: BatchResult): BatchSummary {
    const totalProcessingTime =
      result.endTime.getTime() - result.startTime.getTime();
    const successfulResults = result.results.filter(r => r.success);

    const totalCharactersConverted = successfulResults.reduce(
      (sum, r) => sum + r.stats.convertedCharacters,
      0
    );

    const totalFilesProcessed = successfulResults.reduce(
      (sum, r) => sum + r.stats.filesProcessed,
      0
    );

    const totalErrors = result.results.reduce(
      (sum, r) => sum + r.errors.length,
      0
    );

    const totalWarnings = result.results.reduce(
      (sum, r) => sum + r.warnings.length,
      0
    );

    const averageConversionRate =
      successfulResults.length > 0
        ? successfulResults.reduce(
            (sum, r) => sum + r.stats.conversionRate,
            0
          ) / successfulResults.length
        : 0;

    const processingSpeed =
      totalProcessingTime > 0
        ? Math.round(totalCharactersConverted / (totalProcessingTime / 1000))
        : 0;

    return {
      totalProcessingTime,
      totalCharactersConverted,
      averageConversionRate,
      totalFilesProcessed,
      totalErrors,
      totalWarnings,
      processingSpeed,
    };
  }

  /**
   * 建立空的批次摘要
   */
  private createEmptyBatchSummary(): BatchSummary {
    return {
      totalProcessingTime: 0,
      totalCharactersConverted: 0,
      averageConversionRate: 0,
      totalFilesProcessed: 0,
      totalErrors: 0,
      totalWarnings: 0,
      processingSpeed: 0,
    };
  }

  /**
   * 記錄批次摘要
   */
  private logBatchSummary(result: BatchResult): void {
    const summary = [
      '批次處理摘要:',
      `  總檔案數: ${result.totalFiles}`,
      `  成功處理: ${result.successfulFiles}`,
      `  處理失敗: ${result.failedFiles}`,
      `  跳過檔案: ${result.skippedFiles}`,
      `  總處理時間: ${result.summary.totalProcessingTime}ms`,
      `  總轉換字符: ${result.summary.totalCharactersConverted}`,
      `  平均轉換率: ${(result.summary.averageConversionRate * 100).toFixed(1)}%`,
      `  處理速度: ${result.summary.processingSpeed} 字符/秒`,
      `  總錯誤數: ${result.summary.totalErrors}`,
      `  總警告數: ${result.summary.totalWarnings}`,
    ];

    logger.info(summary.join('\n'));

    // 記錄失敗的檔案
    const failedFiles = result.results.filter(
      r => !r.success && r.errors.length > 0
    );
    if (failedFiles.length > 0) {
      logger.warn('處理失敗的檔案:');
      failedFiles.forEach(result => {
        logger.warn(
          `  ${result.inputPath}: ${result.errors.map(e => e.message).join(', ')}`
        );
      });
    }

    // 記錄跳過的檔案
    const skippedFiles = result.results.filter(r => r.stats.filesSkipped > 0);
    if (skippedFiles.length > 0) {
      logger.info('跳過的檔案:');
      skippedFiles.forEach(result => {
        logger.info(`  ${result.inputPath}: ${result.warnings.join(', ')}`);
      });
    }
  }

  /**
   * 獲取批次處理摘要報告
   */
  getBatchSummaryReport(result: BatchResult): string {
    const successRate =
      result.totalFiles > 0
        ? ((result.successfulFiles / result.totalFiles) * 100).toFixed(1)
        : '0.0';

    const processingTimeSeconds = (
      result.summary.totalProcessingTime / 1000
    ).toFixed(1);

    return [
      '📊 批次處理完成！',
      '',
      `📁 處理結果: ${result.successfulFiles}/${result.totalFiles} 檔案成功 (${successRate}%)`,
      `✅ 成功: ${result.successfulFiles} 個檔案`,
      `❌ 失敗: ${result.failedFiles} 個檔案`,
      `⏭️  跳過: ${result.skippedFiles} 個檔案`,
      '',
      `⏱️  總處理時間: ${processingTimeSeconds} 秒`,
      `📊 總轉換字符: ${result.summary.totalCharactersConverted.toLocaleString()} 個`,
      `📈 平均轉換率: ${(result.summary.averageConversionRate * 100).toFixed(1)}%`,
      `🚀 處理速度: ${result.summary.processingSpeed.toLocaleString()} 字符/秒`,
      '',
      result.summary.totalErrors > 0
        ? `⚠️  總錯誤: ${result.summary.totalErrors} 個`
        : '',
      result.summary.totalWarnings > 0
        ? `💡 總警告: ${result.summary.totalWarnings} 個`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  /**
   * 停止批次處理（清理資源）
   */
  stop(): void {
    this.progressTracker.stopAll();
    logger.debug('批次處理器已停止');
  }

  /**
   * 更新批次處理選項
   */
  updateOptions(newOptions: Partial<BatchProcessingOptions>): void {
    this.options = { ...this.options, ...newOptions };
    logger.debug('批次處理選項已更新', newOptions);
  }

  /**
   * 獲取當前選項
   */
  getOptions(): Required<BatchProcessingOptions> {
    return { ...this.options };
  }
}
