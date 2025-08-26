/**
 * CLI選項型別定義
 * 定義命令列介面選項和相關驗證函數
 */

/**
 * CLI選項介面
 */
export interface CLIOptions {
  /** 輸入檔案路徑或檔案路徑陣列 */
  input: string | string[];
  /** 輸出路徑或檔案名稱 (可選) */
  output?: string;
  /** 詳細輸出模式 */
  verbose?: boolean;
  /** 批次處理模式 */
  batch?: boolean;
  /** 覆蓋現有檔案 */
  overwrite?: boolean;
  /** 顯示幫助訊息 */
  help?: boolean;
  /** 顯示版本資訊 */
  version?: boolean;
  /** 靜默模式 (不顯示進度條) */
  silent?: boolean;
  /** 最大並行處理數量 */
  maxConcurrency?: number;
  /** 輸出格式 (json, text) */
  outputFormat?: OutputFormat;
  /** 日誌級別 */
  logLevel?: LogLevel;
}

/**
 * 輸出格式類型
 */
export type OutputFormat = 'json' | 'text';

/**
 * 日誌級別類型
 */
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

/**
 * 處理選項 (內部使用)
 */
export interface ProcessingOptions {
  /** 輸入檔案路徑陣列 */
  inputPaths: string[];
  /** 輸出目錄或檔案路徑 */
  outputPath: string;
  /** 詳細輸出模式 */
  verbose: boolean;
  /** 批次處理模式 */
  batch: boolean;
  /** 覆蓋現有檔案 */
  overwrite: boolean;
  /** 靜默模式 */
  silent: boolean;
  /** 最大並行處理數量 */
  maxConcurrency: number;
  /** 輸出格式 */
  outputFormat: OutputFormat;
  /** 日誌級別 */
  logLevel: LogLevel;
}

/**
 * CLI驗證結果
 */
export interface CLIValidationResult {
  /** 驗證是否通過 */
  valid: boolean;
  /** 錯誤訊息陣列 */
  errors: string[];
  /** 警告訊息陣列 */
  warnings: string[];
  /** 處理後的選項 (如果驗證通過) */
  processedOptions?: ProcessingOptions;
}

/**
 * 預設CLI選項
 */
export const DEFAULT_CLI_OPTIONS: Partial<CLIOptions> = {
  verbose: false,
  batch: false,
  overwrite: false,
  help: false,
  version: false,
  silent: false,
  maxConcurrency: 4,
  outputFormat: 'text',
  logLevel: 'info',
};

/**
 * 驗證CLI選項是否有效
 */
export function validateCLIOptions(options: unknown): options is CLIOptions {
  if (!options || typeof options !== 'object') {
    return false;
  }

  // Type assertion after basic validation
  const opts = options as Record<string, unknown>;

  // 檢查input字段
  if (!opts['input']) {
    return false;
  }

  if (typeof opts['input'] !== 'string' && !Array.isArray(opts['input'])) {
    return false;
  }

  if (Array.isArray(opts['input'])) {
    if (
      opts['input'].length === 0 ||
      !opts['input'].every((item: unknown) => typeof item === 'string')
    ) {
      return false;
    }
  }

  // 檢查可選字段
  const booleanFields = [
    'verbose',
    'batch',
    'overwrite',
    'help',
    'version',
    'silent',
  ];
  for (const field of booleanFields) {
    if (opts[field] !== undefined && typeof opts[field] !== 'boolean') {
      return false;
    }
  }

  const stringFields = ['output'];
  for (const field of stringFields) {
    if (opts[field] !== undefined && typeof opts[field] !== 'string') {
      return false;
    }
  }

  // 檢查數字字段
  if (opts['maxConcurrency'] !== undefined) {
    if (
      typeof opts['maxConcurrency'] !== 'number' ||
      (opts['maxConcurrency'] as number) < 1
    ) {
      return false;
    }
  }

  // 檢查輸出格式
  if (opts['outputFormat'] !== undefined) {
    const validFormats: OutputFormat[] = ['json', 'text'];
    if (!validFormats.includes(opts['outputFormat'] as OutputFormat)) {
      return false;
    }
  }

  // 檢查日誌級別
  if (opts['logLevel'] !== undefined) {
    const validLevels: LogLevel[] = ['error', 'warn', 'info', 'debug'];
    if (!validLevels.includes(opts['logLevel'] as LogLevel)) {
      return false;
    }
  }

  return true;
}

/**
 * 驗證並處理CLI選項
 */
export function validateAndProcessCLIOptions(
  options: CLIOptions
): CLIValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 基本驗證
  if (!validateCLIOptions(options)) {
    errors.push('無效的CLI選項格式');
    return { valid: false, errors, warnings };
  }

  // 驗證輸入檔案
  const inputPaths = Array.isArray(options.input)
    ? options.input
    : [options.input];

  if (inputPaths.length === 0) {
    errors.push('必須指定至少一個輸入檔案');
  }

  for (const path of inputPaths) {
    if (!path || path.trim() === '') {
      errors.push('輸入檔案路徑不能為空');
    }
  }

  // 驗證批次處理選項
  if (options.batch && inputPaths.length === 1) {
    warnings.push('批次處理模式但只指定了一個輸入檔案');
  }

  // 驗證並行處理數量
  const maxConcurrency =
    options.maxConcurrency ?? DEFAULT_CLI_OPTIONS.maxConcurrency!;
  if (maxConcurrency > 10) {
    warnings.push('並行處理數量過高，可能會影響系統效能');
  }

  // 驗證輸出路徑
  let outputPath = options.output;
  if (!outputPath) {
    if (inputPaths.length === 1) {
      // 單檔案處理：自動生成輸出檔案名稱
      const inputPath = inputPaths[0]!;
      const lastDotIndex = inputPath.lastIndexOf('.');
      if (lastDotIndex > 0) {
        outputPath =
          inputPath.substring(0, lastDotIndex) +
          '_tc' +
          inputPath.substring(lastDotIndex);
      } else {
        outputPath = inputPath + '_tc';
      }
    } else {
      // 多檔案處理：使用當前目錄
      outputPath = './';
    }
  }

  // 如果有錯誤，返回驗證失敗
  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // 建立處理選項
  const processedOptions: ProcessingOptions = {
    inputPaths,
    outputPath,
    verbose: options.verbose ?? DEFAULT_CLI_OPTIONS.verbose!,
    batch: options.batch ?? DEFAULT_CLI_OPTIONS.batch!,
    overwrite: options.overwrite ?? DEFAULT_CLI_OPTIONS.overwrite!,
    silent: options.silent ?? DEFAULT_CLI_OPTIONS.silent!,
    maxConcurrency,
    outputFormat: options.outputFormat ?? DEFAULT_CLI_OPTIONS.outputFormat!,
    logLevel: options.logLevel ?? DEFAULT_CLI_OPTIONS.logLevel!,
  };

  return {
    valid: true,
    errors,
    warnings,
    processedOptions,
  };
}

/**
 * 建立預設CLI選項
 */
export function createDefaultCLIOptions(input: string | string[]): CLIOptions {
  return {
    input,
    ...DEFAULT_CLI_OPTIONS,
  };
}

/**
 * 檢查是否為幫助或版本命令
 */
export function isHelpOrVersionCommand(options: CLIOptions): boolean {
  return options.help === true || options.version === true;
}

/**
 * 格式化CLI選項為字串 (用於日誌)
 */
export function formatCLIOptionsForLog(options: ProcessingOptions): string {
  return JSON.stringify(
    {
      inputCount: options.inputPaths.length,
      outputPath: options.outputPath,
      verbose: options.verbose,
      batch: options.batch,
      overwrite: options.overwrite,
      silent: options.silent,
      maxConcurrency: options.maxConcurrency,
      outputFormat: options.outputFormat,
      logLevel: options.logLevel,
    },
    null,
    2
  );
}
