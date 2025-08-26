/**
 * CLI輸出格式化工具
 * 負責格式化終端輸出，支援詳細模式和一般模式的差異
 */

import { ConversionResult, ConversionStats } from '../models/conversion.js';

/**
 * 顏色代碼 (ANSI)
 */
const Colors = {
  RESET: '\x1b[0m',
  BRIGHT: '\x1b[1m',
  DIM: '\x1b[2m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  MAGENTA: '\x1b[35m',
  CYAN: '\x1b[36m',
  WHITE: '\x1b[37m',
  BG_RED: '\x1b[41m',
  BG_GREEN: '\x1b[42m',
  BG_YELLOW: '\x1b[43m',
} as const;

/**
 * 圖示符號
 */
const Icons = {
  SUCCESS: '✓',
  ERROR: '✗',
  WARNING: '⚠',
  INFO: 'ℹ',
  ARROW: '→',
  BULLET: '•',
  PROGRESS: '▶',
} as const;

/**
 * CLI輸出格式化器
 */
export class CLIFormatter {
  private readonly useColors: boolean;
  private readonly verbose: boolean;

  constructor(options: { useColors?: boolean; verbose?: boolean } = {}) {
    this.useColors = options.useColors ?? this.shouldUseColors();
    this.verbose = options.verbose ?? false;
  }

  /**
   * 檢查是否應該使用顏色
   */
  private shouldUseColors(): boolean {
    // 檢查環境變數和終端支援
    return (
      process.stdout.isTTY &&
      process.env['NO_COLOR'] !== '1' &&
      process.env['FORCE_COLOR'] !== '0'
    );
  }

  /**
   * 應用顏色
   */
  private colorize(text: string, color: string): string {
    if (!this.useColors) {
      return text;
    }
    return `${color}${text}${Colors.RESET}`;
  }

  /**
   * 格式化成功訊息
   */
  formatSuccess(message: string): string {
    const icon = this.colorize(Icons.SUCCESS, Colors.GREEN);
    const text = this.colorize(message, Colors.GREEN);
    return `${icon} ${text}`;
  }

  /**
   * 格式化錯誤訊息
   */
  formatError(message: string, suggestions: string[] = []): string {
    const icon = this.colorize(Icons.ERROR, Colors.RED);
    const title = this.colorize('錯誤', Colors.RED + Colors.BRIGHT);
    let output = `${icon} ${title}: ${message}\n`;

    if (suggestions.length > 0) {
      output +=
        '\n' +
        this.colorize('建議解決方案:', Colors.YELLOW + Colors.BRIGHT) +
        '\n';
      suggestions.forEach(suggestion => {
        const bullet = this.colorize(Icons.BULLET, Colors.YELLOW);
        output += `  ${bullet} ${suggestion}\n`;
      });
    }

    const helpText = this.colorize(
      '使用 --help 查看完整的使用說明',
      Colors.DIM
    );
    output += `\n${helpText}`;

    return output;
  }

  /**
   * 格式化警告訊息
   */
  formatWarning(message: string): string {
    const icon = this.colorize(Icons.WARNING, Colors.YELLOW);
    const title = this.colorize('警告', Colors.YELLOW + Colors.BRIGHT);
    return `${icon} ${title}: ${message}`;
  }

  /**
   * 格式化資訊訊息
   */
  formatInfo(message: string): string {
    const icon = this.colorize(Icons.INFO, Colors.BLUE);
    return `${icon} ${message}`;
  }

  /**
   * 格式化處理開始訊息
   */
  formatProcessingStart(
    inputPath: string,
    index: number,
    total: number
  ): string {
    const progress = this.colorize(`[${index}/${total}]`, Colors.CYAN);
    const arrow = this.colorize(Icons.ARROW, Colors.BLUE);
    const path = this.colorize(inputPath, Colors.BRIGHT);
    return `${progress} ${arrow} 處理: ${path}`;
  }

  /**
   * 格式化處理完成訊息
   */
  formatProcessingComplete(outputPath: string, success: boolean): string {
    if (success) {
      const icon = this.colorize(Icons.SUCCESS, Colors.GREEN);
      const path = this.colorize(outputPath, Colors.GREEN);
      return `${icon} 轉換完成: ${path}`;
    } else {
      const icon = this.colorize(Icons.ERROR, Colors.RED);
      const path = this.colorize(outputPath, Colors.RED);
      return `${icon} 轉換失敗: ${path}`;
    }
  }

  /**
   * 格式化轉換統計資訊
   */
  formatConversionStats(
    stats: ConversionStats,
    verbose: boolean = false
  ): string {
    const lines: string[] = [];

    if (verbose) {
      lines.push(this.colorize('轉換統計:', Colors.CYAN + Colors.BRIGHT));
      lines.push(
        `  總字符數: ${this.colorize(stats.totalCharacters.toLocaleString(), Colors.WHITE)}`
      );
      lines.push(
        `  轉換字符數: ${this.colorize(stats.convertedCharacters.toLocaleString(), Colors.GREEN)}`
      );
      lines.push(
        `  轉換率: ${this.colorize((stats.conversionRate * 100).toFixed(2) + '%', Colors.YELLOW)}`
      );
      lines.push(
        `  處理時間: ${this.colorize(this.formatDuration(stats.processingTime), Colors.BLUE)}`
      );
      lines.push(
        `  處理檔案數: ${this.colorize(stats.filesProcessed.toString(), Colors.MAGENTA)}`
      );
    } else {
      // 簡化版本
      const rate = this.colorize(
        (stats.conversionRate * 100).toFixed(1) + '%',
        Colors.YELLOW
      );
      const time = this.colorize(
        this.formatDuration(stats.processingTime),
        Colors.BLUE
      );
      lines.push(`  轉換率: ${rate}, 耗時: ${time}`);
    }

    return lines.join('\n');
  }

  /**
   * 格式化批次處理摘要
   */
  formatBatchSummary(results: ConversionResult[], totalTime: number): string {
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;

    const lines: string[] = [];

    // 標題
    const title = this.colorize(
      '=== 轉換完成 ===',
      Colors.CYAN + Colors.BRIGHT
    );
    lines.push(title);
    lines.push('');

    // 基本統計
    lines.push(
      `總檔案數: ${this.colorize(results.length.toString(), Colors.WHITE)}`
    );
    lines.push(`成功: ${this.colorize(successCount.toString(), Colors.GREEN)}`);

    if (failCount > 0) {
      lines.push(`失敗: ${this.colorize(failCount.toString(), Colors.RED)}`);
    }

    lines.push(
      `總處理時間: ${this.colorize(this.formatDuration(totalTime), Colors.BLUE)}`
    );

    // 詳細統計 (verbose模式)
    if (this.verbose && results.length > 0) {
      lines.push('');
      lines.push(this.colorize('詳細統計:', Colors.CYAN + Colors.BRIGHT));

      const totalChars = results.reduce(
        (sum, r) => sum + r.stats.totalCharacters,
        0
      );
      const convertedChars = results.reduce(
        (sum, r) => sum + r.stats.convertedCharacters,
        0
      );
      const avgRate = totalChars > 0 ? convertedChars / totalChars : 0;

      lines.push(
        `  總字符數: ${this.colorize(totalChars.toLocaleString(), Colors.WHITE)}`
      );
      lines.push(
        `  轉換字符數: ${this.colorize(convertedChars.toLocaleString(), Colors.GREEN)}`
      );
      lines.push(
        `  平均轉換率: ${this.colorize((avgRate * 100).toFixed(2) + '%', Colors.YELLOW)}`
      );

      if (results.length > 1) {
        const avgTime = totalTime / results.length;
        lines.push(
          `  平均處理時間: ${this.colorize(this.formatDuration(avgTime), Colors.BLUE)}`
        );
      }
    }

    // 失敗檔案列表 (如果有)
    if (failCount > 0 && this.verbose) {
      lines.push('');
      lines.push(this.colorize('失敗檔案:', Colors.RED + Colors.BRIGHT));
      results
        .filter(r => !r.success)
        .forEach(r => {
          const icon = this.colorize(Icons.ERROR, Colors.RED);
          lines.push(`  ${icon} ${r.inputPath}`);
          if (r.errors.length > 0 && r.errors[0]) {
            lines.push(`    ${this.colorize(r.errors[0].message, Colors.DIM)}`);
          }
        });
    }

    return lines.join('\n');
  }

  /**
   * 格式化檔案驗證錯誤
   */
  formatValidationErrors(filePath: string, errors: string[]): string {
    const lines: string[] = [];
    const icon = this.colorize(Icons.ERROR, Colors.RED);
    const path = this.colorize(filePath, Colors.BRIGHT);

    lines.push(`${icon} 檔案驗證失敗: ${path}`);

    errors.forEach(error => {
      const bullet = this.colorize(Icons.BULLET, Colors.RED);
      lines.push(`  ${bullet} ${error}`);
    });

    return lines.join('\n');
  }

  /**
   * 格式化進度訊息
   */
  formatProgress(current: number, total: number, message: string = ''): string {
    const percentage = Math.round((current / total) * 100);
    const progress = this.colorize(`${percentage}%`, Colors.CYAN);
    const counter = this.colorize(`[${current}/${total}]`, Colors.DIM);

    if (message) {
      return `${progress} ${counter} ${message}`;
    }

    return `${progress} ${counter}`;
  }

  /**
   * 格式化幫助訊息標題
   */
  formatHelpSection(title: string): string {
    return this.colorize(title, Colors.CYAN + Colors.BRIGHT);
  }

  /**
   * 格式化命令範例
   */
  formatExample(command: string, description: string): string {
    const cmd = this.colorize(command, Colors.GREEN);
    const desc = this.colorize(description, Colors.DIM);
    return `  ${cmd}  ${desc}`;
  }

  /**
   * 格式化持續時間
   */
  private formatDuration(milliseconds: number): string {
    if (milliseconds < 1000) {
      return `${milliseconds}ms`;
    }

    const seconds = milliseconds / 1000;
    if (seconds < 60) {
      return `${seconds.toFixed(1)}s`;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  }

  /**
   * 建立分隔線
   */
  createSeparator(length: number = 50, char: string = '-'): string {
    return this.colorize(char.repeat(length), Colors.DIM);
  }

  /**
   * 格式化表格行
   */
  formatTableRow(columns: string[], widths: number[]): string {
    return columns.map((col, i) => col.padEnd(widths[i] || 0)).join(' | ');
  }

  /**
   * 清除顏色代碼 (用於檔案輸出)
   */
  stripColors(text: string): string {
    // 移除ANSI顏色代碼
    // eslint-disable-next-line no-control-regex
    return text.replace(/\x1b\[[0-9;]*m/g, '');
  }
}

/**
 * 建立預設格式化器
 */
export function createDefaultFormatter(verbose: boolean = false): CLIFormatter {
  return new CLIFormatter({ verbose });
}

/**
 * 建立無顏色格式化器 (用於檔案輸出)
 */
export function createPlainFormatter(verbose: boolean = false): CLIFormatter {
  return new CLIFormatter({ useColors: false, verbose });
}
