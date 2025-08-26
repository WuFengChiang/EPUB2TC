/**
 * CLI命令定義和參數解析
 * 使用commander.js定義CLI命令和選項
 */

import { Command } from 'commander';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  CLIOptions,
  validateAndProcessCLIOptions,
  ProcessingOptions,
  OutputFormat,
  LogLevel,
} from '../models/cli-options.js';
import { createDefaultFormatter } from '../utils/cli-formatter.js';

/**
 * 建立並配置CLI程式
 */
export function createCLIProgram(): Command {
  const program = new Command();

  // 讀取package.json獲取版本資訊
  const packageJsonPath = join(__dirname, '../../package.json');
  let version = '1.0.0';
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    version = packageJson.version || version;
  } catch (error) {
    // 如果無法讀取package.json，使用預設版本
  }

  // 設定程式基本資訊
  program
    .name('epub-convert')
    .description('將簡體中文EPUB檔案轉換為繁體中文的命令列工具')
    .version(version, '-V, --version', '顯示版本資訊')
    .helpOption('-h, --help', '顯示幫助資訊');

  // 設定主要命令
  program
    .argument('[input...]', '輸入的EPUB檔案路徑 (可指定多個檔案或目錄)')
    .option('-i, --input <files...>', '輸入檔案路徑 (可指定多個)')
    .option('-o, --output <path>', '輸出檔案路徑或目錄')
    .option('-v, --verbose', '顯示詳細處理資訊', false)
    .option('-b, --batch', '批次處理模式', false)
    .option('--overwrite', '覆蓋現有檔案', false)
    .option('-s, --silent', '靜默模式 (不顯示進度條)', false)
    .option(
      '-c, --max-concurrency <number>',
      '最大並行處理數量',
      parseInteger,
      4
    )
    .option(
      '--output-format <format>',
      '輸出格式 (text|json)',
      parseOutputFormat,
      'text'
    )
    .option(
      '--log-level <level>',
      '日誌級別 (error|warn|info|debug)',
      parseLogLevel,
      'info'
    );

  // 設定使用範例
  const formatter = createDefaultFormatter();
  program.addHelpText(
    'after',
    `
${formatter.formatHelpSection('範例:')}
${formatter.formatExample('epub-convert book.epub', '轉換單個檔案')}
${formatter.formatExample('epub-convert book.epub -o output.epub', '指定輸出檔案名稱')}
${formatter.formatExample('epub-convert *.epub -b', '批次轉換多個檔案')}
${formatter.formatExample('epub-convert books/ -b -o converted/', '轉換目錄中的所有EPUB檔案')}
${formatter.formatExample('epub-convert book.epub -v', '顯示詳細處理資訊')}
${formatter.formatExample('epub-convert book.epub --overwrite', '覆蓋現有檔案')}
${formatter.formatExample('epub-convert book.epub -c 8', '使用8個並行處理')}
${formatter.formatExample('epub-convert book.epub --output-format json', '輸出JSON格式結果')}

${formatter.formatHelpSection('注意:')}
  • 如果未指定輸出檔案名稱，將自動在原檔案名稱後加上 "_tc" 後綴
  • 批次處理模式會自動處理目錄中的所有EPUB檔案
  • 使用 --verbose 選項可以查看詳細的轉換過程資訊
  • 支援彩色輸出，可使用 NO_COLOR=1 環境變數停用顏色
`
  );

  return program;
}

/**
 * 解析CLI參數並返回選項
 */
export function parseCLIArguments(args: string[]): {
  options: CLIOptions;
  processedOptions?: ProcessingOptions;
  errors: string[];
  warnings: string[];
} {
  const program = createCLIProgram();

  try {
    // 解析命令列參數
    program.parse(args);
    const opts = program.opts();
    const inputArgs = program.args;

    // 建立CLI選項物件
    const cliOptions: CLIOptions = {
      input: determineInputFiles(opts['input'], inputArgs),
      output: opts['output'],
      verbose: opts['verbose'],
      batch: opts['batch'],
      overwrite: opts['overwrite'],
      silent: opts['silent'],
      maxConcurrency: opts['maxConcurrency'],
      outputFormat: opts['outputFormat'],
      logLevel: opts['logLevel'],
    };

    // 驗證和處理選項
    const validationResult = validateAndProcessCLIOptions(cliOptions);

    const result: {
      options: CLIOptions;
      processedOptions?: ProcessingOptions;
      errors: string[];
      warnings: string[];
    } = {
      options: cliOptions,
      errors: validationResult.errors,
      warnings: validationResult.warnings,
    };

    if (validationResult.processedOptions) {
      result.processedOptions = validationResult.processedOptions;
    }

    return result;
  } catch (error) {
    // 處理commander.js的錯誤
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      options: { input: [] },
      errors: [`參數解析錯誤: ${errorMessage}`],
      warnings: [],
    };
  }
}

/**
 * 確定輸入檔案列表
 */
function determineInputFiles(
  optionInput: string[] | undefined,
  argInput: string[]
): string | string[] {
  // 優先使用 --input 選項
  if (optionInput && optionInput.length > 0) {
    return optionInput.length === 1 ? optionInput[0]! : optionInput;
  }

  // 使用位置參數
  if (argInput && argInput.length > 0) {
    return argInput.length === 1 ? argInput[0]! : argInput;
  }

  // 如果都沒有，返回空陣列
  return [];
}

/**
 * 解析整數參數
 */
function parseInteger(value: string): number {
  const parsed = parseInt(value, 10);
  if (isNaN(parsed) || parsed < 1) {
    throw new Error(`無效的數字: ${value}`);
  }
  return parsed;
}

/**
 * 解析輸出格式參數
 */
function parseOutputFormat(value: string): OutputFormat {
  const validFormats: OutputFormat[] = ['text', 'json'];
  if (!validFormats.includes(value as OutputFormat)) {
    throw new Error(
      `無效的輸出格式: ${value}。有效選項: ${validFormats.join(', ')}`
    );
  }
  return value as OutputFormat;
}

/**
 * 解析日誌級別參數
 */
function parseLogLevel(value: string): LogLevel {
  const validLevels: LogLevel[] = ['error', 'warn', 'info', 'debug'];
  if (!validLevels.includes(value as LogLevel)) {
    throw new Error(
      `無效的日誌級別: ${value}。有效選項: ${validLevels.join(', ')}`
    );
  }
  return value as LogLevel;
}

/**
 * 顯示使用說明
 */
export function showHelp(): void {
  const program = createCLIProgram();
  program.help();
}

/**
 * 顯示版本資訊
 */
export function showVersion(): void {
  const program = createCLIProgram();
  console.log(program.version());
}

/**
 * 檢查是否為幫助命令
 */
export function isHelpCommand(args: string[]): boolean {
  return args.includes('-h') || args.includes('--help');
}

/**
 * 檢查是否為版本命令
 */
export function isVersionCommand(args: string[]): boolean {
  return args.includes('-V') || args.includes('--version');
}

/**
 * 驗證CLI參數的完整性
 */
export function validateCLIArguments(args: string[]): {
  valid: boolean;
  errors: string[];
  suggestions: string[];
} {
  const errors: string[] = [];
  const suggestions: string[] = [];

  // 檢查是否有參數
  if (args.length <= 2) {
    // args[0] 是 node, args[1] 是腳本路徑
    errors.push('未指定任何輸入檔案');
    suggestions.push('請指定至少一個EPUB檔案路徑');
    suggestions.push('使用 --help 查看使用說明');
  }

  // 檢查是否有無效的選項組合
  const hasInput = args.some(arg => arg === '-i' || arg === '--input');
  const hasPositionalArgs =
    args.length > 2 && !args.slice(2).every(arg => arg.startsWith('-'));

  if (hasInput && hasPositionalArgs) {
    suggestions.push('建議只使用一種方式指定輸入檔案：位置參數或 --input 選項');
  }

  return {
    valid: errors.length === 0,
    errors,
    suggestions,
  };
}

/**
 * 格式化CLI錯誤訊息
 */
export function formatCLIError(
  error: string,
  suggestions: string[] = []
): string {
  const formatter = createDefaultFormatter();
  return formatter.formatError(error, suggestions);
}

/**
 * 格式化CLI警告訊息
 */
export function formatCLIWarning(warning: string): string {
  const formatter = createDefaultFormatter();
  return formatter.formatWarning(warning);
}
