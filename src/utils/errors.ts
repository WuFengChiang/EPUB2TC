/**
 * 錯誤處理系統
 * 定義應用程式中使用的錯誤類別層次和錯誤處理工具
 */

/**
 * 基礎錯誤類別，所有自訂錯誤都應繼承此類別
 */
export abstract class EPUBConverterError extends Error {
  abstract readonly type: string;
  public readonly timestamp: Date;
  public readonly context: Record<string, unknown> | undefined;

  constructor(message: string, context?: Record<string, unknown>) {
    super(message);
    this.name = this.constructor.name;
    this.timestamp = new Date();
    this.context = context;

    // 確保錯誤堆疊正確顯示
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * 取得錯誤的詳細資訊
   */
  getDetails(): ErrorDetails {
    return {
      type: this.type,
      name: this.name,
      message: this.message,
      timestamp: this.timestamp,
      context: this.context,
      stack: this.stack,
    };
  }

  /**
   * 取得使用者友善的錯誤訊息
   */
  abstract getUserFriendlyMessage(): string;

  /**
   * 取得建議的解決方案
   */
  abstract getSuggestions(): string[];
}

/**
 * 檔案驗證相關錯誤
 */
export class ValidationError extends EPUBConverterError {
  readonly type = 'VALIDATION';

  constructor(
    message: string,
    public readonly filePath: string,
    public readonly validationType: ValidationType,
    context?: Record<string, unknown>
  ) {
    super(message, { ...context, filePath, validationType });
  }

  getUserFriendlyMessage(): string {
    switch (this.validationType) {
      case 'FILE_NOT_FOUND':
        return `找不到檔案：${this.filePath}`;
      case 'INVALID_FORMAT':
        return `檔案格式無效：${this.filePath}`;
      case 'CORRUPTED_EPUB':
        return `EPUB檔案損壞：${this.filePath}`;
      case 'ENCRYPTED_CONTENT':
        return `檔案包含加密內容，無法處理：${this.filePath}`;
      case 'FILE_TOO_LARGE':
        return `檔案過大：${this.filePath}`;
      case 'MISSING_REQUIRED_FILES':
        return `EPUB檔案缺少必要檔案：${this.filePath}`;
      default:
        return `檔案驗證失敗：${this.message}`;
    }
  }

  getSuggestions(): string[] {
    switch (this.validationType) {
      case 'FILE_NOT_FOUND':
        return ['請檢查檔案路徑是否正確', '確認檔案是否存在', '檢查檔案權限'];
      case 'INVALID_FORMAT':
        return [
          '確認檔案是有效的EPUB格式',
          '嘗試使用其他EPUB閱讀器開啟檔案',
          '檢查檔案是否完整下載',
        ];
      case 'CORRUPTED_EPUB':
        return [
          '重新下載原始檔案',
          '使用EPUB修復工具',
          '檢查檔案是否在傳輸過程中損壞',
        ];
      case 'ENCRYPTED_CONTENT':
        return [
          '移除DRM保護後再進行轉換',
          '聯繫出版商取得無保護版本',
          '使用支援DRM的工具先解密',
        ];
      case 'FILE_TOO_LARGE':
        return ['考慮分割大檔案', '增加系統記憶體', '使用批次處理模式'];
      default:
        return ['請檢查檔案完整性', '確認EPUB格式正確'];
    }
  }
}

/**
 * 中文轉換相關錯誤
 */
export class ConversionError extends EPUBConverterError {
  readonly type = 'CONVERSION';

  constructor(
    message: string,
    public readonly conversionType: ConversionType,
    public readonly sourceText?: string,
    context?: Record<string, unknown>
  ) {
    super(message, { ...context, conversionType, sourceText });
  }

  getUserFriendlyMessage(): string {
    switch (this.conversionType) {
      case 'TEXT_CONVERSION_FAILED':
        return '文字轉換失敗';
      case 'HTML_PARSING_ERROR':
        return 'HTML內容解析錯誤';
      case 'ENCODING_ERROR':
        return '文字編碼錯誤';
      case 'SPECIAL_CHARACTER_ERROR':
        return '特殊字符處理錯誤';
      default:
        return `轉換過程發生錯誤：${this.message}`;
    }
  }

  getSuggestions(): string[] {
    switch (this.conversionType) {
      case 'TEXT_CONVERSION_FAILED':
        return [
          '檢查原始文字是否包含無效字符',
          '嘗試使用不同的轉換引擎',
          '手動檢查問題文字段落',
        ];
      case 'HTML_PARSING_ERROR':
        return [
          '檢查HTML標籤是否正確閉合',
          '驗證HTML語法',
          '檢查是否有特殊字符影響解析',
        ];
      case 'ENCODING_ERROR':
        return [
          '確認檔案編碼格式',
          '嘗試使用UTF-8編碼',
          '檢查原始檔案是否包含無效字符',
        ];
      default:
        return ['檢查轉換設定', '嘗試重新轉換'];
    }
  }
}

/**
 * 檔案系統操作相關錯誤
 */
export class FileSystemError extends EPUBConverterError {
  readonly type = 'FILESYSTEM';

  constructor(
    message: string,
    public readonly operation: FileSystemOperation,
    public readonly path?: string,
    context?: Record<string, unknown>
  ) {
    super(message, { ...context, operation, path });
  }

  getUserFriendlyMessage(): string {
    const pathInfo = this.path ? ` (${this.path})` : '';

    switch (this.operation) {
      case 'READ':
        return `讀取檔案失敗${pathInfo}`;
      case 'WRITE':
        return `寫入檔案失敗${pathInfo}`;
      case 'DELETE':
        return `刪除檔案失敗${pathInfo}`;
      case 'CREATE_DIRECTORY':
        return `建立目錄失敗${pathInfo}`;
      case 'COPY':
        return `複製檔案失敗${pathInfo}`;
      case 'MOVE':
        return `移動檔案失敗${pathInfo}`;
      default:
        return `檔案系統操作失敗：${this.message}`;
    }
  }

  getSuggestions(): string[] {
    switch (this.operation) {
      case 'READ':
        return [
          '檢查檔案是否存在',
          '確認讀取權限',
          '檢查檔案是否被其他程式佔用',
        ];
      case 'WRITE':
        return ['檢查寫入權限', '確認磁碟空間充足', '檢查目標目錄是否存在'];
      case 'DELETE':
        return [
          '檢查刪除權限',
          '確認檔案未被其他程式使用',
          '檢查檔案是否為唯讀',
        ];
      case 'CREATE_DIRECTORY':
        return ['檢查父目錄權限', '確認目錄名稱有效', '檢查磁碟空間'];
      default:
        return ['檢查檔案權限', '確認磁碟空間充足'];
    }
  }
}

/**
 * 批次處理相關錯誤
 */
export class BatchProcessingError extends EPUBConverterError {
  readonly type = 'BATCH_PROCESSING';

  constructor(
    message: string,
    public readonly failedFiles: string[],
    public readonly totalFiles: number,
    context?: Record<string, unknown>
  ) {
    super(message, { ...context, failedFiles, totalFiles });
  }

  getUserFriendlyMessage(): string {
    const failedCount = this.failedFiles.length;
    return `批次處理部分失敗：${failedCount}/${this.totalFiles} 個檔案處理失敗`;
  }

  getSuggestions(): string[] {
    return [
      '檢查失敗檔案的錯誤詳情',
      '嘗試單獨處理失敗的檔案',
      '檢查檔案權限和格式',
      '考慮分批處理大量檔案',
    ];
  }
}

/**
 * 網路相關錯誤（未來擴展用）
 */
export class NetworkError extends EPUBConverterError {
  readonly type = 'NETWORK';

  constructor(
    message: string,
    public readonly url?: string,
    public readonly statusCode?: number,
    context?: Record<string, unknown>
  ) {
    super(message, { ...context, url, statusCode });
  }

  getUserFriendlyMessage(): string {
    if (this.statusCode) {
      return `網路請求失敗 (${this.statusCode})：${this.url || ''}`;
    }
    return `網路連線錯誤：${this.message}`;
  }

  getSuggestions(): string[] {
    return ['檢查網路連線', '確認URL是否正確', '檢查防火牆設定', '稍後重試'];
  }
}

// 型別定義
export type ValidationType =
  | 'FILE_NOT_FOUND'
  | 'INVALID_FORMAT'
  | 'CORRUPTED_EPUB'
  | 'ENCRYPTED_CONTENT'
  | 'FILE_TOO_LARGE'
  | 'MISSING_REQUIRED_FILES';

export type ConversionType =
  | 'TEXT_CONVERSION_FAILED'
  | 'HTML_PARSING_ERROR'
  | 'ENCODING_ERROR'
  | 'SPECIAL_CHARACTER_ERROR';

export type FileSystemOperation =
  | 'READ'
  | 'WRITE'
  | 'DELETE'
  | 'CREATE_DIRECTORY'
  | 'COPY'
  | 'MOVE';

export interface ErrorDetails {
  type: string;
  name: string;
  message: string;
  timestamp: Date;
  context: Record<string, unknown> | undefined;
  stack: string | undefined;
}

export interface ErrorReport {
  error: ErrorDetails;
  userMessage: string;
  suggestions: string[];
  severity: ErrorSeverity;
}

export type ErrorSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * 錯誤處理工具類別
 */
export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorReports: ErrorReport[] = [];

  private constructor() {}

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  /**
   * 處理錯誤並生成報告
   */
  handleError(error: Error): ErrorReport {
    const report = this.createErrorReport(error);
    this.errorReports.push(report);
    return report;
  }

  /**
   * 建立錯誤報告
   */
  private createErrorReport(error: Error): ErrorReport {
    if (error instanceof EPUBConverterError) {
      return {
        error: error.getDetails(),
        userMessage: error.getUserFriendlyMessage(),
        suggestions: error.getSuggestions(),
        severity: this.determineSeverity(error),
      };
    }

    // 處理未知錯誤
    return {
      error: {
        type: 'UNKNOWN',
        name: error.name,
        message: error.message,
        timestamp: new Date(),
        context: undefined,
        stack: error.stack,
      },
      userMessage: `發生未預期的錯誤：${error.message}`,
      suggestions: [
        '請檢查輸入參數',
        '嘗試重新執行',
        '如果問題持續，請回報此錯誤',
      ],
      severity: 'MEDIUM',
    };
  }

  /**
   * 判斷錯誤嚴重程度
   */
  public determineSeverity(error: EPUBConverterError): ErrorSeverity {
    switch (error.type) {
      case 'VALIDATION': {
        const validationError = error as ValidationError;
        switch (validationError.validationType) {
          case 'FILE_NOT_FOUND':
          case 'CORRUPTED_EPUB':
          case 'ENCRYPTED_CONTENT':
            return 'HIGH';
          case 'FILE_TOO_LARGE':
            return 'MEDIUM';
          default:
            return 'MEDIUM';
        }
      }

      case 'CONVERSION': {
        const conversionError = error as ConversionError;
        switch (conversionError.conversionType) {
          case 'HTML_PARSING_ERROR':
            return 'HIGH';
          case 'ENCODING_ERROR':
            return 'MEDIUM';
          default:
            return 'LOW';
        }
      }

      case 'FILESYSTEM': {
        const fsError = error as FileSystemError;
        switch (fsError.operation) {
          case 'WRITE':
          case 'CREATE_DIRECTORY':
            return 'HIGH';
          default:
            return 'MEDIUM';
        }
      }

      case 'BATCH_PROCESSING':
        return 'MEDIUM';

      case 'NETWORK':
        return 'LOW';

      default:
        return 'MEDIUM';
    }
  }

  /**
   * 取得所有錯誤報告
   */
  getAllReports(): ErrorReport[] {
    return [...this.errorReports];
  }

  /**
   * 清除錯誤報告
   */
  clearReports(): void {
    this.errorReports = [];
  }

  /**
   * 取得特定嚴重程度的錯誤
   */
  getReportsBySeverity(severity: ErrorSeverity): ErrorReport[] {
    return this.errorReports.filter(report => report.severity === severity);
  }

  /**
   * 檢查是否有嚴重錯誤
   */
  hasCriticalErrors(): boolean {
    return this.errorReports.some(report => report.severity === 'CRITICAL');
  }

  /**
   * 生成錯誤摘要
   */
  generateSummary(): ErrorSummary {
    const summary: ErrorSummary = {
      totalErrors: this.errorReports.length,
      criticalErrors: 0,
      highErrors: 0,
      mediumErrors: 0,
      lowErrors: 0,
      errorTypes: new Map(),
    };

    this.errorReports.forEach(report => {
      // 統計嚴重程度
      switch (report.severity) {
        case 'CRITICAL':
          summary.criticalErrors++;
          break;
        case 'HIGH':
          summary.highErrors++;
          break;
        case 'MEDIUM':
          summary.mediumErrors++;
          break;
        case 'LOW':
          summary.lowErrors++;
          break;
      }

      // 統計錯誤類型
      const errorType = report.error.type;
      const currentCount = summary.errorTypes.get(errorType) || 0;
      summary.errorTypes.set(errorType, currentCount + 1);
    });

    return summary;
  }
}

export interface ErrorSummary {
  totalErrors: number;
  criticalErrors: number;
  highErrors: number;
  mediumErrors: number;
  lowErrors: number;
  errorTypes: Map<string, number>;
}

/**
 * 錯誤恢復策略
 */
export class ErrorRecovery {
  /**
   * 嘗試從檔案系統錯誤中恢復
   */
  static async recoverFromFileSystemError(
    error: FileSystemError,
    retryCount: number = 3
  ): Promise<boolean> {
    if (retryCount <= 0) return false;

    switch (error.operation) {
      case 'WRITE': {
        // 嘗試建立目錄後重試
        try {
          const { dirname } = await import('path');
          const { promises: fs } = await import('fs');
          if (error.path) {
            const dir = dirname(error.path);
            await fs.mkdir(dir, { recursive: true });
            return true;
          }
        } catch {
          return false;
        }
        break;
      }

      case 'READ':
        // 等待一段時間後重試（可能檔案被佔用）
        await new Promise(resolve => setTimeout(resolve, 1000));
        return retryCount > 1;

      default:
        return false;
    }

    return false;
  }

  /**
   * 嘗試從轉換錯誤中恢復
   */
  static async recoverFromConversionError(
    error: ConversionError,
    fallbackStrategy?: 'SKIP' | 'PRESERVE_ORIGINAL'
  ): Promise<{ recovered: boolean; result?: string }> {
    switch (error.conversionType) {
      case 'TEXT_CONVERSION_FAILED':
        if (fallbackStrategy === 'PRESERVE_ORIGINAL' && error.sourceText) {
          return { recovered: true, result: error.sourceText };
        }
        if (fallbackStrategy === 'SKIP') {
          return { recovered: true, result: '' };
        }
        break;

      case 'SPECIAL_CHARACTER_ERROR':
        if (error.sourceText) {
          // 移除特殊字符後重試
          let cleanText = '';
          for (let i = 0; i < error.sourceText.length; i++) {
            const charCode = error.sourceText.charCodeAt(i);
            // 跳過控制字符 (0-31, 127-159)
            if (
              !(
                (charCode >= 0 && charCode <= 31) ||
                (charCode >= 127 && charCode <= 159)
              )
            ) {
              cleanText += error.sourceText[i];
            }
          }
          return { recovered: true, result: cleanText };
        }
        break;

      default:
        return { recovered: false };
    }

    return { recovered: false };
  }

  /**
   * 優雅降級處理
   */
  static gracefulDegradation(
    errors: EPUBConverterError[],
    options: GracefulDegradationOptions = {}
  ): DegradationResult {
    const criticalErrors = errors.filter(
      error =>
        ErrorHandler.getInstance().determineSeverity(error) === 'CRITICAL'
    );

    if (criticalErrors.length > 0) {
      return {
        canContinue: false,
        reason: '發現嚴重錯誤，無法繼續處理',
        criticalErrors: criticalErrors.map(e => e.message),
      };
    }

    const highErrors = errors.filter(
      error => ErrorHandler.getInstance().determineSeverity(error) === 'HIGH'
    );

    if (highErrors.length > (options.maxHighErrors || 5)) {
      return {
        canContinue: false,
        reason: '高嚴重性錯誤過多，建議停止處理',
        criticalErrors: highErrors.map(e => e.message),
      };
    }

    return {
      canContinue: true,
      warnings: errors
        .filter(
          e => ErrorHandler.getInstance().determineSeverity(e) !== 'CRITICAL'
        )
        .map(e => e.message),
    };
  }
}

export interface GracefulDegradationOptions {
  maxHighErrors?: number;
  maxMediumErrors?: number;
  continueOnWarnings?: boolean;
}

export interface DegradationResult {
  canContinue: boolean;
  reason?: string;
  criticalErrors?: string[];
  warnings?: string[];
}

/**
 * 錯誤格式化工具
 */
export class ErrorFormatter {
  /**
   * 格式化錯誤報告為CLI輸出
   */
  static formatForCLI(report: ErrorReport): string {
    const severityIcon = this.getSeverityIcon(report.severity);
    const lines = [`${severityIcon} ${report.userMessage}`, ''];

    if (report.suggestions.length > 0) {
      lines.push('建議解決方案：');
      report.suggestions.forEach((suggestion, index) => {
        lines.push(`  ${index + 1}. ${suggestion}`);
      });
      lines.push('');
    }

    if (report.error.context) {
      lines.push('詳細資訊：');
      Object.entries(report.error.context).forEach(([key, value]) => {
        lines.push(`  ${key}: ${value}`);
      });
    }

    return lines.join('\n');
  }

  /**
   * 格式化錯誤摘要
   */
  static formatSummary(summary: ErrorSummary): string {
    const lines = [
      '錯誤處理摘要',
      '================',
      `總錯誤數: ${summary.totalErrors}`,
      `嚴重錯誤: ${summary.criticalErrors}`,
      `高級錯誤: ${summary.highErrors}`,
      `中級錯誤: ${summary.mediumErrors}`,
      `低級錯誤: ${summary.lowErrors}`,
      '',
    ];

    if (summary.errorTypes.size > 0) {
      lines.push('錯誤類型分布：');
      summary.errorTypes.forEach((count, type) => {
        lines.push(`  ${type}: ${count}`);
      });
    }

    return lines.join('\n');
  }

  private static getSeverityIcon(severity: ErrorSeverity): string {
    switch (severity) {
      case 'CRITICAL':
        return '🚨';
      case 'HIGH':
        return '❌';
      case 'MEDIUM':
        return '⚠️';
      case 'LOW':
        return 'ℹ️';
      default:
        return '❓';
    }
  }
}
