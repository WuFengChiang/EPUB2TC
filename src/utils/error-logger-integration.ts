/**
 * 錯誤處理與日誌系統整合
 * 提供錯誤處理和日誌記錄的統一介面
 */

import { Logger, getLogger } from './logger';
import {
  EPUBConverterError,
  ErrorHandler,
  ErrorReport,
  ErrorFormatter,
  ErrorRecovery,
  GracefulDegradationOptions,
  DegradationResult,
} from './errors';

/**
 * 錯誤日誌整合器
 * 統一處理錯誤記錄、日誌輸出和錯誤恢復
 */
export class ErrorLoggerIntegration {
  private errorHandler: ErrorHandler;
  private logger: Logger;

  constructor(logger?: Logger) {
    this.errorHandler = ErrorHandler.getInstance();
    this.logger = logger || getLogger();
  }

  /**
   * 處理錯誤並記錄日誌
   */
  handleAndLogError(
    error: Error,
    context?: Record<string, unknown>
  ): ErrorReport {
    const report = this.errorHandler.handleError(error);

    // 記錄到日誌系統
    this.logErrorReport(report, context);

    return report;
  }

  /**
   * 記錄錯誤報告到日誌系統
   */
  private logErrorReport(
    report: ErrorReport,
    context?: Record<string, unknown>
  ): void {
    const logContext = {
      ...context,
      errorType: report.error.type,
      severity: report.severity,
      timestamp: report.error.timestamp,
      errorContext: report.error.context,
    };

    switch (report.severity) {
      case 'CRITICAL':
      case 'HIGH':
        this.logger.error(report.userMessage, logContext);
        // 記錄建議解決方案
        if (report.suggestions.length > 0) {
          this.logger.error('建議解決方案:', {
            suggestions: report.suggestions,
          });
        }
        break;

      case 'MEDIUM':
        this.logger.warn(report.userMessage, logContext);
        if (report.suggestions.length > 0) {
          this.logger.warn('建議解決方案:', {
            suggestions: report.suggestions,
          });
        }
        break;

      case 'LOW':
        this.logger.info(report.userMessage, logContext);
        break;
    }

    // 在詳細模式下記錄完整錯誤堆疊
    if (report.error.stack) {
      this.logger.debug('錯誤堆疊:', { stack: report.error.stack });
    }
  }

  /**
   * 處理批次操作中的錯誤
   */
  handleBatchErrors(
    errors: Error[],
    context?: Record<string, unknown>
  ): { reports: ErrorReport[]; canContinue: boolean; summary: string } {
    const reports = errors.map(error => this.handleAndLogError(error, context));

    // 執行優雅降級檢查
    const epubErrors = errors.filter(
      e => e instanceof EPUBConverterError
    ) as EPUBConverterError[];
    const degradationResult = ErrorRecovery.gracefulDegradation(epubErrors);

    // 生成摘要
    const summary = this.generateBatchErrorSummary(reports, degradationResult);
    this.logger.info('批次錯誤處理摘要', { summary });

    return {
      reports,
      canContinue: degradationResult.canContinue,
      summary,
    };
  }

  /**
   * 嘗試錯誤恢復並記錄結果
   */
  async attemptErrorRecovery(error: EPUBConverterError): Promise<boolean> {
    this.logger.debug('嘗試錯誤恢復', {
      errorType: error.type,
      message: error.message,
    });

    let recovered = false;

    try {
      switch (error.type) {
        case 'FILESYSTEM': {
          const { FileSystemError } = await import('./errors');
          if (error instanceof FileSystemError) {
            recovered = await ErrorRecovery.recoverFromFileSystemError(error);
          }
          break;
        }

        case 'CONVERSION': {
          const { ConversionError } = await import('./errors');
          if (error instanceof ConversionError) {
            const result = await ErrorRecovery.recoverFromConversionError(
              error,
              'PRESERVE_ORIGINAL'
            );
            recovered = result.recovered;
          }
          break;
        }

        default:
          this.logger.debug('無可用的恢復策略', { errorType: error.type });
          break;
      }

      if (recovered) {
        this.logger.info('錯誤恢復成功', {
          errorType: error.type,
          message: error.message,
        });
      } else {
        this.logger.warn('錯誤恢復失敗', {
          errorType: error.type,
          message: error.message,
        });
      }
    } catch (recoveryError) {
      this.logger.error('錯誤恢復過程中發生異常', {
        originalError: error.message,
        recoveryError:
          recoveryError instanceof Error
            ? recoveryError.message
            : String(recoveryError),
      });
    }

    return recovered;
  }

  /**
   * 生成並輸出錯誤摘要報告
   */
  generateAndLogSummary(): void {
    const summary = this.errorHandler.generateSummary();
    const formattedSummary = ErrorFormatter.formatSummary(summary);

    this.logger.info('錯誤處理總結報告');
    console.log('\n' + formattedSummary);

    // 如果有嚴重錯誤，額外警告
    if (summary.criticalErrors > 0 || summary.highErrors > 0) {
      this.logger.warn(
        `發現 ${summary.criticalErrors} 個嚴重錯誤和 ${summary.highErrors} 個高級錯誤`
      );
    }
  }

  /**
   * 清除錯誤記錄
   */
  clearErrors(): void {
    this.errorHandler.clearReports();
    this.logger.debug('已清除錯誤記錄');
  }

  /**
   * 檢查是否有阻塞性錯誤
   */
  hasBlockingErrors(): boolean {
    const reports = this.errorHandler.getAllReports();
    const hasBlocking = reports.some(
      report => report.severity === 'CRITICAL' || report.severity === 'HIGH'
    );

    if (hasBlocking) {
      this.logger.warn('檢測到阻塞性錯誤，建議停止處理');
    }

    return hasBlocking;
  }

  /**
   * 生成批次錯誤摘要
   */
  private generateBatchErrorSummary(
    reports: ErrorReport[],
    degradationResult: DegradationResult
  ): string {
    const lines = [
      `處理了 ${reports.length} 個錯誤`,
      `可以繼續處理: ${degradationResult.canContinue ? '是' : '否'}`,
    ];

    if (degradationResult.reason) {
      lines.push(`原因: ${degradationResult.reason}`);
    }

    if (
      degradationResult.criticalErrors &&
      degradationResult.criticalErrors.length > 0
    ) {
      lines.push(`嚴重錯誤: ${degradationResult.criticalErrors.length} 個`);
    }

    if (degradationResult.warnings && degradationResult.warnings.length > 0) {
      lines.push(`警告: ${degradationResult.warnings.length} 個`);
    }

    // 按嚴重程度統計
    const severityCounts = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };

    reports.forEach(report => {
      severityCounts[report.severity]++;
    });

    lines.push('嚴重程度分布:');
    Object.entries(severityCounts).forEach(([severity, count]) => {
      if (count > 0) {
        lines.push(`  ${severity}: ${count}`);
      }
    });

    return lines.join('\n');
  }

  /**
   * 設定錯誤處理選項
   */
  configureErrorHandling(options: {
    enableVerboseLogging?: boolean;
    enableFileLogging?: boolean;
    logFilePath?: string;
    gracefulDegradationOptions?: GracefulDegradationOptions;
  }): void {
    if (options.enableVerboseLogging) {
      this.logger.enableVerbose();
    }

    if (options.enableFileLogging) {
      this.logger.enableFileLogging(options.logFilePath);
    }

    this.logger.info('錯誤處理配置已更新', options);
  }

  /**
   * 取得錯誤統計資訊
   */
  getErrorStatistics(): {
    totalErrors: number;
    errorsBySeverity: Record<string, number>;
    errorsByType: Record<string, number>;
    hasBlockingErrors: boolean;
  } {
    const summary = this.errorHandler.generateSummary();

    return {
      totalErrors: summary.totalErrors,
      errorsBySeverity: {
        CRITICAL: summary.criticalErrors,
        HIGH: summary.highErrors,
        MEDIUM: summary.mediumErrors,
        LOW: summary.lowErrors,
      },
      errorsByType: Object.fromEntries(summary.errorTypes),
      hasBlockingErrors: this.hasBlockingErrors(),
    };
  }
}

/**
 * 全域錯誤日誌整合器實例
 */
let globalErrorLogger: ErrorLoggerIntegration | null = null;

/**
 * 初始化全域錯誤日誌整合器
 */
export function initializeErrorLogger(logger?: Logger): ErrorLoggerIntegration {
  globalErrorLogger = new ErrorLoggerIntegration(logger);
  return globalErrorLogger;
}

/**
 * 取得全域錯誤日誌整合器
 */
export function getErrorLogger(): ErrorLoggerIntegration {
  if (!globalErrorLogger) {
    globalErrorLogger = new ErrorLoggerIntegration();
  }
  return globalErrorLogger;
}

/**
 * 便利函數：處理錯誤並記錄
 */
export function handleError(
  error: Error,
  context?: Record<string, unknown>
): ErrorReport {
  return getErrorLogger().handleAndLogError(error, context);
}

/**
 * 便利函數：嘗試錯誤恢復
 */
export async function attemptRecovery(
  error: EPUBConverterError
): Promise<boolean> {
  return getErrorLogger().attemptErrorRecovery(error);
}

/**
 * 便利函數：檢查是否有阻塞性錯誤
 */
export function hasBlockingErrors(): boolean {
  return getErrorLogger().hasBlockingErrors();
}

/**
 * 便利函數：生成錯誤摘要
 */
export function generateErrorSummary(): void {
  getErrorLogger().generateAndLogSummary();
}
