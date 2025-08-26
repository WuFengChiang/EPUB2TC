/**
 * 轉換相關型別定義
 * 定義轉換結果、統計資訊和錯誤處理的TypeScript介面
 */

/**
 * 轉換結果
 */
export interface ConversionResult {
  /** 轉換是否成功 */
  success: boolean;
  /** 輸入檔案路徑 */
  inputPath: string;
  /** 輸出檔案路徑 */
  outputPath: string;
  /** 轉換統計資訊 */
  stats: ConversionStats;
  /** 轉換過程中的錯誤 */
  errors: ConversionError[];
  /** 警告訊息 */
  warnings: string[];
  /** 處理開始時間 */
  startTime: Date;
  /** 處理結束時間 */
  endTime: Date;
}

/**
 * 轉換統計資訊
 */
export interface ConversionStats {
  /** 總字符數 */
  totalCharacters: number;
  /** 已轉換字符數 */
  convertedCharacters: number;
  /** 轉換率 (0-1之間的小數) */
  conversionRate: number;
  /** 處理時間 (毫秒) */
  processingTime: number;
  /** 處理的檔案數量 */
  filesProcessed: number;
  /** 處理的HTML檔案數量 */
  htmlFilesProcessed: number;
  /** 跳過的檔案數量 */
  filesSkipped: number;
}

/**
 * 轉換錯誤類型
 */
export type ConversionErrorType =
  | 'VALIDATION'
  | 'CONVERSION'
  | 'IO'
  | 'PARSING'
  | 'UNKNOWN';

/**
 * 轉換錯誤
 */
export interface ConversionError {
  /** 錯誤類型 */
  type: ConversionErrorType;
  /** 錯誤訊息 */
  message: string;
  /** 發生錯誤的檔案 (可選) */
  file?: string;
  /** 發生錯誤的行號 (可選) */
  line?: number;
  /** 錯誤的詳細上下文 (可選) */
  context?: string;
  /** 錯誤發生時間 */
  timestamp: Date;
}

/**
 * 批次處理結果
 */
export interface BatchResult {
  /** 總檔案數 */
  totalFiles: number;
  /** 成功處理的檔案數 */
  successfulFiles: number;
  /** 失敗的檔案數 */
  failedFiles: number;
  /** 跳過的檔案數 */
  skippedFiles: number;
  /** 每個檔案的轉換結果 */
  results: ConversionResult[];
  /** 批次處理摘要 */
  summary: BatchSummary;
  /** 批次處理開始時間 */
  startTime: Date;
  /** 批次處理結束時間 */
  endTime: Date;
}

/**
 * 批次處理摘要
 */
export interface BatchSummary {
  /** 總處理時間 (毫秒) */
  totalProcessingTime: number;
  /** 總轉換字符數 */
  totalCharactersConverted: number;
  /** 平均轉換率 */
  averageConversionRate: number;
  /** 總處理的檔案數 */
  totalFilesProcessed: number;
  /** 總錯誤數 */
  totalErrors: number;
  /** 總警告數 */
  totalWarnings: number;
  /** 處理速度 (字符/秒) */
  processingSpeed: number;
}

/**
 * 驗證ConversionResult是否有效
 */
export function validateConversionResult(
  result: any
): result is ConversionResult {
  if (!result || typeof result !== 'object') {
    return false;
  }

  // 檢查必要字段
  if (typeof result.success !== 'boolean') {
    return false;
  }

  if (typeof result.inputPath !== 'string' || result.inputPath.trim() === '') {
    return false;
  }

  if (
    typeof result.outputPath !== 'string' ||
    result.outputPath.trim() === ''
  ) {
    return false;
  }

  if (!result.stats || !validateConversionStats(result.stats)) {
    return false;
  }

  if (
    !Array.isArray(result.errors) ||
    !result.errors.every(validateConversionError)
  ) {
    return false;
  }

  if (
    !Array.isArray(result.warnings) ||
    !result.warnings.every((w: any) => typeof w === 'string')
  ) {
    return false;
  }

  if (
    !(result.startTime instanceof Date) ||
    !(result.endTime instanceof Date)
  ) {
    return false;
  }

  return true;
}

/**
 * 驗證ConversionStats是否有效
 */
export function validateConversionStats(stats: any): stats is ConversionStats {
  if (!stats || typeof stats !== 'object') {
    return false;
  }

  const numericFields = [
    'totalCharacters',
    'convertedCharacters',
    'conversionRate',
    'processingTime',
    'filesProcessed',
    'htmlFilesProcessed',
    'filesSkipped',
  ];

  for (const field of numericFields) {
    if (typeof stats[field] !== 'number' || stats[field] < 0) {
      return false;
    }
  }

  // 轉換率應該在0-1之間
  if (stats.conversionRate > 1) {
    return false;
  }

  return true;
}

/**
 * 驗證ConversionError是否有效
 */
export function validateConversionError(error: any): error is ConversionError {
  if (!error || typeof error !== 'object') {
    return false;
  }

  // 檢查錯誤類型
  const validTypes: ConversionErrorType[] = [
    'VALIDATION',
    'CONVERSION',
    'IO',
    'PARSING',
    'UNKNOWN',
  ];
  if (!validTypes.includes(error.type)) {
    return false;
  }

  // 檢查必要字段
  if (typeof error.message !== 'string' || error.message.trim() === '') {
    return false;
  }

  if (!(error.timestamp instanceof Date)) {
    return false;
  }

  // 檢查可選字段
  if (error.file !== undefined && typeof error.file !== 'string') {
    return false;
  }

  if (error.line !== undefined && typeof error.line !== 'number') {
    return false;
  }

  if (error.context !== undefined && typeof error.context !== 'string') {
    return false;
  }

  return true;
}

/**
 * 驗證BatchResult是否有效
 */
export function validateBatchResult(result: any): result is BatchResult {
  if (!result || typeof result !== 'object') {
    return false;
  }

  // 檢查數字字段
  const numericFields = [
    'totalFiles',
    'successfulFiles',
    'failedFiles',
    'skippedFiles',
  ];
  for (const field of numericFields) {
    if (typeof result[field] !== 'number' || result[field] < 0) {
      return false;
    }
  }

  // 檢查結果陣列
  if (
    !Array.isArray(result.results) ||
    !result.results.every(validateConversionResult)
  ) {
    return false;
  }

  // 檢查摘要
  if (!result.summary || !validateBatchSummary(result.summary)) {
    return false;
  }

  // 檢查時間
  if (
    !(result.startTime instanceof Date) ||
    !(result.endTime instanceof Date)
  ) {
    return false;
  }

  return true;
}

/**
 * 驗證BatchSummary是否有效
 */
export function validateBatchSummary(summary: any): summary is BatchSummary {
  if (!summary || typeof summary !== 'object') {
    return false;
  }

  const numericFields = [
    'totalProcessingTime',
    'totalCharactersConverted',
    'averageConversionRate',
    'totalFilesProcessed',
    'totalErrors',
    'totalWarnings',
    'processingSpeed',
  ];

  for (const field of numericFields) {
    if (typeof summary[field] !== 'number' || summary[field] < 0) {
      return false;
    }
  }

  // 平均轉換率應該在0-1之間
  if (summary.averageConversionRate > 1) {
    return false;
  }

  return true;
}

/**
 * 建立空的轉換統計資訊
 */
export function createEmptyConversionStats(): ConversionStats {
  return {
    totalCharacters: 0,
    convertedCharacters: 0,
    conversionRate: 0,
    processingTime: 0,
    filesProcessed: 0,
    htmlFilesProcessed: 0,
    filesSkipped: 0,
  };
}

/**
 * 建立轉換錯誤
 */
export function createConversionError(
  type: ConversionErrorType,
  message: string,
  file?: string,
  line?: number,
  context?: string
): ConversionError {
  const error: ConversionError = {
    type,
    message,
    timestamp: new Date(),
  };

  if (file !== undefined) {
    error.file = file;
  }

  if (line !== undefined) {
    error.line = line;
  }

  if (context !== undefined) {
    error.context = context;
  }

  return error;
}
