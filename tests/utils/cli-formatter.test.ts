/**
 * CLI格式化器測試
 */

import {
  CLIFormatter,
  createDefaultFormatter,
  createPlainFormatter,
} from '../../src/utils/cli-formatter';
import { ConversionResult, ConversionStats } from '../../src/models/conversion';

describe('CLIFormatter', () => {
  let formatter: CLIFormatter;
  let plainFormatter: CLIFormatter;

  beforeEach(() => {
    formatter = createDefaultFormatter(false);
    plainFormatter = createPlainFormatter(false);
  });

  describe('基本訊息格式化', () => {
    test('應該格式化成功訊息', () => {
      const result = formatter.formatSuccess('轉換完成');
      expect(result).toContain('轉換完成');
      expect(result).toContain('✓');
    });

    test('應該格式化錯誤訊息', () => {
      const result = formatter.formatError('檔案不存在', [
        '檢查路徑',
        '確認權限',
      ]);
      expect(result).toContain('錯誤');
      expect(result).toContain('檔案不存在');
      expect(result).toContain('檢查路徑');
      expect(result).toContain('確認權限');
      expect(result).toContain('--help');
    });

    test('應該格式化警告訊息', () => {
      const result = formatter.formatWarning('檔案可能損壞');
      expect(result).toContain('警告');
      expect(result).toContain('檔案可能損壞');
      expect(result).toContain('⚠');
    });

    test('應該格式化資訊訊息', () => {
      const result = formatter.formatInfo('開始處理');
      expect(result).toContain('開始處理');
      expect(result).toContain('ℹ');
    });
  });

  describe('處理進度格式化', () => {
    test('應該格式化處理開始訊息', () => {
      const result = formatter.formatProcessingStart(
        '/path/to/book.epub',
        1,
        3
      );
      expect(result).toContain('[1/3]');
      expect(result).toContain('/path/to/book.epub');
      expect(result).toContain('處理');
      expect(result).toContain('→');
    });

    test('應該格式化處理完成訊息 - 成功', () => {
      const result = formatter.formatProcessingComplete(
        '/path/to/output.epub',
        true
      );
      expect(result).toContain('轉換完成');
      expect(result).toContain('/path/to/output.epub');
      expect(result).toContain('✓');
    });

    test('應該格式化處理完成訊息 - 失敗', () => {
      const result = formatter.formatProcessingComplete(
        '/path/to/output.epub',
        false
      );
      expect(result).toContain('轉換失敗');
      expect(result).toContain('/path/to/output.epub');
      expect(result).toContain('✗');
    });

    test('應該格式化進度百分比', () => {
      const result = formatter.formatProgress(3, 10, '處理中');
      expect(result).toContain('30%');
      expect(result).toContain('[3/10]');
      expect(result).toContain('處理中');
    });
  });

  describe('統計資訊格式化', () => {
    const mockStats: ConversionStats = {
      totalCharacters: 10000,
      convertedCharacters: 8500,
      conversionRate: 0.85,
      processingTime: 1500,
      filesProcessed: 3,
      htmlFilesProcessed: 2,
      filesSkipped: 0,
    };

    test('應該格式化詳細統計資訊', () => {
      const result = formatter.formatConversionStats(mockStats, true);
      expect(result).toContain('轉換統計');
      expect(result).toContain('10,000');
      expect(result).toContain('8,500');
      expect(result).toContain('85.00%');
      expect(result).toContain('1.5s');
      expect(result).toContain('3');
    });

    test('應該格式化簡化統計資訊', () => {
      const result = formatter.formatConversionStats(mockStats, false);
      expect(result).toContain('85.0%');
      expect(result).toContain('1.5s');
      expect(result).not.toContain('轉換統計');
    });
  });

  describe('批次處理摘要格式化', () => {
    const mockResults: ConversionResult[] = [
      {
        success: true,
        inputPath: '/path/to/book1.epub',
        outputPath: '/path/to/book1_tc.epub',
        stats: {
          totalCharacters: 5000,
          convertedCharacters: 4500,
          conversionRate: 0.9,
          processingTime: 800,
          filesProcessed: 1,
          htmlFilesProcessed: 1,
          filesSkipped: 0,
        },
        errors: [],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      },
      {
        success: false,
        inputPath: '/path/to/book2.epub',
        outputPath: '/path/to/book2_tc.epub',
        stats: {
          totalCharacters: 0,
          convertedCharacters: 0,
          conversionRate: 0,
          processingTime: 100,
          filesProcessed: 0,
          htmlFilesProcessed: 0,
          filesSkipped: 1,
        },
        errors: [
          {
            type: 'VALIDATION',
            message: '檔案格式錯誤',
            file: 'book2.epub',
            timestamp: new Date(),
          },
        ],
        warnings: [],
        startTime: new Date(),
        endTime: new Date(),
      },
    ];

    test('應該格式化批次處理摘要', () => {
      const result = formatter.formatBatchSummary(mockResults, 2000);
      const plainResult = formatter.stripColors(result);
      expect(plainResult).toContain('轉換完成');
      expect(plainResult).toContain('總檔案數: 2');
      expect(plainResult).toContain('成功: 1');
      expect(plainResult).toContain('失敗: 1');
      expect(plainResult).toContain('2.0s');
    });

    test('應該在詳細模式下顯示更多資訊', () => {
      const verboseFormatter = createDefaultFormatter(true);
      const result = verboseFormatter.formatBatchSummary(mockResults, 2000);
      expect(result).toContain('詳細統計');
      expect(result).toContain('總字符數');
      expect(result).toContain('平均轉換率');
      expect(result).toContain('失敗檔案');
    });
  });

  describe('顏色處理', () => {
    test('應該移除顏色代碼', () => {
      const coloredText = formatter.formatSuccess('測試訊息');
      const plainText = formatter.stripColors(coloredText);
      // eslint-disable-next-line no-control-regex
      expect(plainText).not.toMatch(/\x1b\[[0-9;]*m/);
      expect(plainText).toContain('測試訊息');
    });

    test('無顏色格式化器不應該包含顏色代碼', () => {
      const result = plainFormatter.formatSuccess('測試訊息');
      // eslint-disable-next-line no-control-regex
      expect(result).not.toMatch(/\x1b\[[0-9;]*m/);
      expect(result).toContain('測試訊息');
    });
  });

  describe('工具函數', () => {
    test('應該建立分隔線', () => {
      const separator = formatter.createSeparator(10, '=');
      const plainSeparator = formatter.stripColors(separator);
      expect(plainSeparator).toHaveLength(10);
      expect(plainSeparator).toContain('=');
    });

    test('應該格式化表格行', () => {
      const result = formatter.formatTableRow(
        ['列1', '列2', '列3'],
        [10, 15, 20]
      );
      expect(result).toContain('列1');
      expect(result).toContain('列2');
      expect(result).toContain('列3');
      expect(result).toContain(' | ');
    });

    test('應該格式化幫助區段標題', () => {
      const result = formatter.formatHelpSection('範例');
      expect(result).toContain('範例');
    });

    test('應該格式化命令範例', () => {
      const result = formatter.formatExample(
        'epub-convert book.epub',
        '轉換檔案'
      );
      expect(result).toContain('epub-convert book.epub');
      expect(result).toContain('轉換檔案');
    });
  });

  describe('驗證錯誤格式化', () => {
    test('應該格式化檔案驗證錯誤', () => {
      const errors = ['檔案格式無效', '缺少必要檔案'];
      const result = formatter.formatValidationErrors(
        '/path/to/book.epub',
        errors
      );
      expect(result).toContain('檔案驗證失敗');
      expect(result).toContain('/path/to/book.epub');
      expect(result).toContain('檔案格式無效');
      expect(result).toContain('缺少必要檔案');
    });
  });
});
