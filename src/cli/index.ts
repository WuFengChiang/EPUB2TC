#!/usr/bin/env node

/**
 * EPUB中文轉換器CLI主程式
 * 整合所有核心功能，提供命令列介面
 */

import { exit } from 'process';
import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import {
  parseCLIArguments,
  showHelp,
  showVersion,
  isHelpCommand,
  isVersionCommand,
} from './commands.js';
import { EPUBProcessor } from '../core/epub-processor.js';
import { BatchProcessor } from '../core/batch-processor.js';
import { Logger, LogLevel } from '../utils/logger.js';
import { ProgressTracker } from '../utils/progress.js';
import { ProcessingOptions } from '../models/cli-options.js';
import { ConversionResult } from '../models/conversion.js';
import {
  CLIFormatter,
  createDefaultFormatter,
} from '../utils/cli-formatter.js';
import { createChineseConverter } from '../core/converter';

/**
 * CLI應用程式類別
 */
class EPUBConverterCLI {
  private logger: Logger;
  private processor: EPUBProcessor;
  private batchProcessor: BatchProcessor;
  private progressTracker: ProgressTracker;
  private formatter: CLIFormatter;

  constructor() {
    // 初始化時使用預設配置，稍後會根據CLI選項更新
    this.logger = new Logger({
      level: LogLevel.INFO,
      verbose: false,
      enableConsole: true,
      logToFile: false,
    });
    this.processor = new EPUBProcessor();
    this.batchProcessor = new BatchProcessor();
    this.progressTracker = new ProgressTracker();
    this.formatter = createDefaultFormatter();
  }

  /**
   * 主要執行方法
   */
  async run(args: string[]): Promise<void> {
    try {
      // 檢查是否為幫助或版本命令
      if (isHelpCommand(args)) {
        showHelp();
        return;
      }

      if (isVersionCommand(args)) {
        showVersion();
        return;
      }

      // 解析CLI參數
      const parseResult = parseCLIArguments(args);

      // 檢查解析錯誤
      if (parseResult.errors.length > 0) {
        this.handleErrors(parseResult.errors);
        return;
      }

      // 顯示警告訊息
      if (parseResult.warnings.length > 0) {
        this.handleWarnings(parseResult.warnings);
      }

      // 確保有處理選項
      if (!parseResult.processedOptions) {
        this.handleErrors(['無法處理CLI選項']);
        return;
      }

      // 更新logger配置
      this.updateLoggerConfig(parseResult.processedOptions);

      // 執行轉換
      await this.executeConversion(parseResult.processedOptions);
    } catch (error) {
      this.handleFatalError(error);
    }
  }

  /**
   * 更新logger配置
   */
  private updateLoggerConfig(options: ProcessingOptions): void {
    this.logger = new Logger({
      level: this.mapLogLevel(options.logLevel),
      verbose: options.verbose,
      enableConsole: !options.silent,
      logToFile: options.verbose, // 詳細模式時啟用檔案日誌
    });

    // 更新格式化器配置
    this.formatter = createDefaultFormatter(options.verbose);
  }

  /**
   * 映射日誌級別
   */
  private mapLogLevel(level: string): LogLevel {
    switch (level) {
      case 'error':
        return LogLevel.ERROR;
      case 'warn':
        return LogLevel.WARN;
      case 'info':
        return LogLevel.INFO;
      case 'debug':
        return LogLevel.DEBUG;
      default:
        return LogLevel.INFO;
    }
  }

  /**
   * 執行轉換處理
   */
  private async executeConversion(options: ProcessingOptions): Promise<void> {
    this.logger.info('開始EPUB轉換處理');
    this.logger.debug(`處理選項: ${JSON.stringify(options, null, 2)}`);

    try {
      // 判斷是否使用批次處理
      if (options.inputPaths.length > 1 || options.batch) {
        // 使用批次處理器
        await this.executeBatchConversion(options);
      } else {
        // 單檔案處理
        await this.executeSingleFileConversion(options);
      }
    } catch (error) {
      if (!options.silent) {
        this.progressTracker.stopAll();
        this.batchProcessor.stop();
      }
      throw error;
    }
  }

  /**
   * 執行批次轉換
   */
  private async executeBatchConversion(
    options: ProcessingOptions
  ): Promise<void> {
    this.logger.info(`開始批次處理 ${options.inputPaths.length} 個輸入項目`);

    // 配置批次處理選項
    const batchOptions: {
      overwrite: boolean;
      verbose: boolean;
      concurrency: number;
      continueOnError: boolean;
      suffix: string;
      outputDir?: string;
    } = {
      overwrite: options.overwrite,
      verbose: options.verbose,
      concurrency: options.maxConcurrency,
      continueOnError: true,
      suffix: '_tc',
    };

    // 只有在指定了輸出目錄時才設定
    if (options.outputPath && options.outputPath.endsWith('/')) {
      batchOptions.outputDir = options.outputPath;
    }

    // 執行批次處理
    const batchResult = await this.batchProcessor.processBatch(
      options.inputPaths,
      batchOptions
    );

    // 顯示結果
    if (!options.silent) {
      if (options.outputFormat === 'json') {
        console.log(
          JSON.stringify(
            {
              summary: {
                totalFiles: batchResult.totalFiles,
                successfulFiles: batchResult.successfulFiles,
                failedFiles: batchResult.failedFiles,
                skippedFiles: batchResult.skippedFiles,
                totalProcessingTime: batchResult.summary.totalProcessingTime,
                totalCharactersConverted:
                  batchResult.summary.totalCharactersConverted,
                averageConversionRate:
                  batchResult.summary.averageConversionRate,
                processingSpeed: batchResult.summary.processingSpeed,
              },
              results: batchResult.results.map(r => ({
                inputPath: r.inputPath,
                outputPath: r.outputPath,
                success: r.success,
                stats: r.stats,
                errorCount: r.errors.length,
                warningCount: r.warnings.length,
              })),
            },
            null,
            2
          )
        );
      } else {
        console.log(
          '\n' + this.batchProcessor.getBatchSummaryReport(batchResult)
        );
      }
    }

    // 如果有失敗的檔案，以非零狀態碼退出
    if (batchResult.failedFiles > 0) {
      exit(1);
    }
  }

  /**
   * 執行單檔案轉換
   */
  private async executeSingleFileConversion(
    options: ProcessingOptions
  ): Promise<void> {
    const inputPath = options.inputPaths[0];
    if (!inputPath) {
      this.logger.error('未指定輸入檔案');
      exit(1);
    }

    // 驗證輸入檔案
    const validatedInputs = await this.validateInputFiles([inputPath]);
    if (validatedInputs.length === 0) {
      this.logger.error('沒有找到有效的輸入檔案');
      exit(1);
    }

    const validatedInput = validatedInputs[0]!;
    const outputPath = await this.determineOutputPath(validatedInput, options);

    // 初始化進度追蹤
    if (!options.silent) {
      this.progressTracker.initSingleFileProgress(validatedInput, 100);
    }

    try {
      // 檢查輸出檔案是否存在
      if (existsSync(outputPath) && !options.overwrite) {
        const warningMsg = `輸出檔案已存在，跳過: ${outputPath}`;
        console.log(this.formatter.formatWarning(warningMsg));
        console.log(
          this.formatter.formatInfo('使用 --overwrite 選項來覆蓋現有檔案')
        );
        return;
      }

      // 使用格式化器顯示處理開始訊息
      if (!options.silent) {
        console.log(this.formatter.formatProcessingStart(validatedInput, 1, 1));
      }

      // 執行轉換
      const result = await this.processor.processFile(
        validatedInput,
        outputPath
      );

      // 完成進度追蹤
      if (!options.silent) {
        this.progressTracker.completeSingleFileProgress('轉換完成');
      }

      // 顯示結果
      if (!options.silent) {
        if (options.outputFormat === 'json') {
          console.log(
            JSON.stringify(
              {
                inputPath: result.inputPath,
                outputPath: result.outputPath,
                success: result.success,
                stats: result.stats,
                errorCount: result.errors.length,
                warningCount: result.warnings.length,
              },
              null,
              2
            )
          );
        } else {
          console.log(
            this.formatter.formatProcessingComplete(outputPath, result.success)
          );

          if (result.success && options.verbose) {
            console.log(
              this.formatter.formatConversionStats(result.stats, true)
            );
          }
        }
      }

      // 記錄詳細錯誤 (如果有)
      if (!result.success) {
        this.logConversionErrors(result);
        exit(1);
      }
    } catch (error) {
      if (!options.silent) {
        this.progressTracker.stopAll();
      }
      this.logger.error(`處理檔案時發生錯誤: ${validatedInput}`, error);
      exit(1);
    }
  }

  /**
   * 驗證輸入檔案
   */
  private async validateInputFiles(inputPaths: string[]): Promise<string[]> {
    const validFiles: string[] = [];

    for (const inputPath of inputPaths) {
      const resolvedPath = resolve(inputPath);

      if (!existsSync(resolvedPath)) {
        this.logger.error(`檔案不存在: ${inputPath}`);
        continue;
      }

      // 檢查是否為EPUB檔案
      if (!inputPath.toLowerCase().endsWith('.epub')) {
        this.logger.warn(`檔案可能不是EPUB格式: ${inputPath}`);
      }

      validFiles.push(resolvedPath);
    }

    return validFiles;
  }

  /**
   * 確定輸出路徑
   */
  private async determineOutputPath(
    inputPath: string,
    options: ProcessingOptions
  ): Promise<string> {
    if (
      options.inputPaths.length === 1 &&
      options.outputPath &&
      !options.outputPath.endsWith('/')
    ) {
      // 單檔案且指定了具體輸出檔案名稱
      return resolve(options.outputPath);
    }

    // 自動生成輸出檔案名稱
    const inputDir = dirname(inputPath);
    const inputName = inputPath.substring(inputPath.lastIndexOf('/') + 1);
    const nameWithoutExt = inputName.replace(/\.epub$/i, '');

    // 將檔案名稱轉換為繁體中文
    let convertedName = nameWithoutExt;
    try {
      const converter = createChineseConverter();
      const conversionResult = await converter.convertText(nameWithoutExt);
      convertedName = conversionResult.convertedText;
    } catch (error) {
      // 如果轉換失敗，使用原始檔案名稱
      this.logger.warn(
        `檔案名稱轉換失敗，使用原始名稱: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    const outputName = `${convertedName}_tc.epub`;

    if (options.outputPath && options.outputPath.endsWith('/')) {
      // 指定了輸出目錄
      return resolve(options.outputPath, outputName);
    }

    // 使用輸入檔案的目錄
    return resolve(inputDir, outputName);
  }

  /**
   * 記錄轉換錯誤
   */
  private logConversionErrors(result: ConversionResult): void {
    if (result.errors.length > 0) {
      this.logger.error('轉換錯誤:');
      result.errors.forEach(error => {
        this.logger.error(`  ${error.type}: ${error.message}`);
        if (error.file) {
          this.logger.error(`    檔案: ${error.file}`);
        }
      });
    }

    if (result.warnings.length > 0) {
      this.logger.warn('轉換警告:');
      result.warnings.forEach(warning => {
        this.logger.warn(`  ${warning}`);
      });
    }
  }

  /**
   * 處理錯誤訊息
   */
  private handleErrors(errors: string[]): void {
    errors.forEach(error => {
      console.error(
        this.formatter.formatError(error, [
          '請檢查輸入檔案路徑是否正確',
          '確保檔案為有效的EPUB格式',
          '使用 --help 查看使用說明',
        ])
      );
    });
    exit(1);
  }

  /**
   * 處理警告訊息
   */
  private handleWarnings(warnings: string[]): void {
    warnings.forEach(warning => {
      console.warn(this.formatter.formatWarning(warning));
    });
  }

  /**
   * 處理致命錯誤
   */
  private handleFatalError(error: unknown): void {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(
      this.formatter.formatError(`發生未預期的錯誤: ${errorMessage}`, [
        '請檢查系統資源是否充足',
        '確保有足夠的磁碟空間',
        '如果問題持續發生，請回報此錯誤',
      ])
    );

    if (error instanceof Error && error.stack && this.formatter) {
      console.error('\n' + this.formatter.createSeparator());
      console.error('錯誤堆疊:');
      console.error(error.stack);
    }

    exit(1);
  }
}

/**
 * 主程式入口點
 */
async function main(): Promise<void> {
  const cli = new EPUBConverterCLI();
  await cli.run(process.argv);
}

// 處理未捕獲的異常
process.on('unhandledRejection', reason => {
  console.error('未處理的Promise拒絕:', reason);
  exit(1);
});

process.on('uncaughtException', error => {
  console.error('未捕獲的異常:', error);
  exit(1);
});

// 執行主程式
if (require.main === module) {
  main().catch(error => {
    console.error('程式執行失敗:', error);
    exit(1);
  });
}
