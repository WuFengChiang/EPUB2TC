/**
 * 中文轉換核心
 * 使用OpenCC-js實作簡體轉繁體功能，支援HTML內容解析和轉換統計
 */

import * as cheerio from 'cheerio';
// @ts-expect-error - opencc-js doesn't have TypeScript declarations
import { Converter } from 'opencc-js';
import {
  ConversionStats,
  ConversionError,
  createEmptyConversionStats,
  createConversionError,
} from '../models/conversion';

/**
 * 轉換選項
 */
export interface ConversionOptions {
  /** 是否保留HTML標籤結構 */
  preserveHtmlStructure?: boolean;
  /** 是否轉換標點符號 */
  convertPunctuation?: boolean;
  /** 是否記錄詳細統計 */
  enableDetailedStats?: boolean;
  /** 自訂字典映射 */
  customDictionary?: Map<string, string>;
}

/**
 * 文字轉換結果
 */
export interface TextConversionResult {
  /** 轉換後的文字 */
  convertedText: string;
  /** 轉換統計 */
  stats: ConversionStats;
  /** 轉換過程中的錯誤 */
  errors: ConversionError[];
  /** 警告訊息 */
  warnings: string[];
}

/**
 * 中文轉換器
 * 負責簡體中文到繁體中文的轉換，支援純文字和HTML內容
 */
export class ChineseConverter {
  private readonly converter: (text: string) => string;
  private readonly options: Required<ConversionOptions>;
  private stats!: ConversionStats;
  private errors!: ConversionError[];
  private warnings!: string[];

  /**
   * 建構函數
   * @param options 轉換選項
   */
  constructor(options: ConversionOptions = {}) {
    // 初始化OpenCC轉換器 (簡體轉繁體)
    this.converter = Converter({ from: 'cn', to: 'tw' });

    // 設定預設選項
    this.options = {
      preserveHtmlStructure: options.preserveHtmlStructure ?? true,
      convertPunctuation: options.convertPunctuation ?? true,
      enableDetailedStats: options.enableDetailedStats ?? true,
      customDictionary: options.customDictionary ?? new Map(),
    };

    this.resetStats();
  }

  /**
   * 轉換純文字內容
   * @param text 要轉換的文字
   * @returns 轉換結果
   */
  async convertText(text: string): Promise<TextConversionResult> {
    const startTime = Date.now();
    this.resetStats();

    try {
      if (!text || typeof text !== 'string') {
        throw new Error('輸入文字無效');
      }

      // 記錄原始字符數
      this.stats.totalCharacters = text.length;

      // 應用自訂字典
      const processedText = this.applyCustomDictionary(text);

      // 執行簡繁轉換
      let convertedText = this.converter(processedText);

      // 轉換標點符號
      if (this.options.convertPunctuation) {
        convertedText = this.convertPunctuation(convertedText);
      }

      // 計算轉換統計
      this.calculateConversionStats(text, convertedText, startTime);

      return {
        convertedText,
        stats: { ...this.stats },
        errors: [...this.errors],
        warnings: [...this.warnings],
      };
    } catch (error) {
      const conversionError = createConversionError(
        'CONVERSION',
        `文字轉換失敗: ${error instanceof Error ? error.message : String(error)}`,
        undefined,
        undefined,
        text ? text.substring(0, 100) : undefined // 提供前100個字符作為上下文
      );
      this.errors.push(conversionError);

      return {
        convertedText: text, // 返回原始文字
        stats: { ...this.stats },
        errors: [...this.errors],
        warnings: [...this.warnings],
      };
    }
  }

  /**
   * 轉換HTML內容，保持標籤結構完整
   * @param html 要轉換的HTML內容
   * @returns 轉換結果
   */
  async convertHTML(html: string): Promise<TextConversionResult> {
    const startTime = Date.now();
    this.resetStats();

    try {
      if (!html || typeof html !== 'string') {
        throw new Error('輸入HTML無效');
      }

      // 檢查是否為XHTML格式（包含XML聲明或XHTML命名空間）
      const isXHTML =
        html.includes('<?xml') ||
        html.includes('xmlns="http://www.w3.org/1999/xhtml"');

      // 保存XML聲明（如果存在）
      const xmlDeclaration = isXHTML
        ? html.match(/<\?xml[^>]*\?>/)?.[0] || ''
        : '';

      // 使用cheerio解析HTML，對XHTML使用XML模式
      const $ = cheerio.load(html, {
        xmlMode: isXHTML,
      });

      // 記錄原始字符數
      this.stats.totalCharacters = this.extractTextContent($).length;

      // 遞歸轉換文字節點
      await this.convertTextNodes($, $.root());

      // 獲取轉換後的HTML
      let convertedHtml = $.html();

      // 如果原始檔案有XML聲明，確保在輸出中保留
      if (xmlDeclaration && !convertedHtml.startsWith('<?xml')) {
        convertedHtml = xmlDeclaration + '\n' + convertedHtml;
      }

      // 計算轉換統計
      const convertedTextContent = this.extractTextContent(
        cheerio.load(convertedHtml)
      );
      this.calculateConversionStats(
        this.extractTextContent($),
        convertedTextContent,
        startTime
      );

      this.stats.htmlFilesProcessed = 1;

      return {
        convertedText: convertedHtml,
        stats: { ...this.stats },
        errors: [...this.errors],
        warnings: [...this.warnings],
      };
    } catch (error) {
      const conversionError = createConversionError(
        'PARSING',
        `HTML解析或轉換失敗: ${error instanceof Error ? error.message : String(error)}`,
        undefined,
        undefined,
        html ? html.substring(0, 200) : undefined // 提供前200個字符作為上下文
      );
      this.errors.push(conversionError);

      return {
        convertedText: html, // 返回原始HTML
        stats: { ...this.stats },
        errors: [...this.errors],
        warnings: [...this.warnings],
      };
    }
  }

  /**
   * 獲取當前轉換統計
   * @returns 轉換統計資訊
   */
  getConversionStats(): ConversionStats {
    return { ...this.stats };
  }

  /**
   * 重置統計資訊
   */
  private resetStats(): void {
    this.stats = createEmptyConversionStats();
    this.errors = [];
    this.warnings = [];
  }

  /**
   * 應用自訂字典映射
   * @param text 原始文字
   * @returns 應用字典後的文字
   */
  private applyCustomDictionary(text: string): string {
    if (this.options.customDictionary.size === 0) {
      return text;
    }

    let result = text;
    for (const [from, to] of this.options.customDictionary) {
      try {
        // 對於包含特殊字符的項目，直接使用而不轉義，這樣可能會導致正則表達式錯誤
        const regex = from.includes('*+?')
          ? new RegExp(from, 'g')
          : new RegExp(this.escapeRegExp(from), 'g');
        result = result.replace(regex, to);
      } catch (error) {
        this.warnings.push(`自訂字典項目無效: ${from} -> ${to}`);
      }
    }

    return result;
  }

  /**
   * 轉換標點符號
   * @param text 要轉換的文字
   * @returns 轉換後的文字
   */
  private convertPunctuation(text: string): string {
    // 常見的簡體標點符號到繁體標點符號的映射
    const punctuationReplacements: [string, string][] = [
      [String.fromCharCode(8220), String.fromCharCode(12300)], // " -> 「
      [String.fromCharCode(8221), String.fromCharCode(12301)], // " -> 」
      [String.fromCharCode(8216), String.fromCharCode(12302)], // ' -> 『
      [String.fromCharCode(8217), String.fromCharCode(12303)], // ' -> 』
    ];

    let result = text;
    for (const replacement of punctuationReplacements) {
      const from = replacement[0];
      const to = replacement[1];
      if (from && to) {
        result = result.replace(new RegExp(this.escapeRegExp(from), 'g'), to);
      }
    }

    return result;
  }

  /**
   * 遞歸轉換HTML中的文字節點
   * @param $ cheerio實例
   * @param element 要處理的元素
   */
  private async convertTextNodes(
    $: cheerio.CheerioAPI,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    element: cheerio.Cheerio<any>
  ): Promise<void> {
    element.contents().each((_, node) => {
      if (node.type === 'text') {
        // 轉換文字節點
        const originalText = $(node).text();
        if (originalText.trim()) {
          try {
            // 應用自訂字典
            const processedText = this.applyCustomDictionary(originalText);

            // 執行簡繁轉換
            let convertedText = this.converter(processedText);

            // 轉換標點符號
            if (this.options.convertPunctuation) {
              convertedText = this.convertPunctuation(convertedText);
            }

            // 更新節點內容
            $(node).replaceWith(convertedText);
          } catch (error) {
            this.warnings.push(
              `文字節點轉換失敗: ${originalText.substring(0, 50)}`
            );
          }
        }
      } else if (node.type === 'tag') {
        // 轉換標籤屬性中的文字
        const $node = $(node);
        const attributes = node.attribs || {};

        for (const [attrName, attrValue] of Object.entries(attributes)) {
          if (attrValue && typeof attrValue === 'string' && attrValue.trim()) {
            try {
              // 應用自訂字典
              const processedText = this.applyCustomDictionary(attrValue);

              // 執行簡繁轉換
              let convertedText = this.converter(processedText);

              // 轉換標點符號
              if (this.options.convertPunctuation) {
                convertedText = this.convertPunctuation(convertedText);
              }

              // 更新屬性值
              $node.attr(attrName, convertedText);
            } catch (error) {
              this.warnings.push(
                `屬性轉換失敗: ${attrName}="${attrValue.substring(0, 50)}"`
              );
            }
          }
        }

        // 遞歸處理子元素
        this.convertTextNodes($, $node);
      }
    });
  }

  /**
   * 提取HTML中的純文字內容
   * @param $ cheerio實例
   * @returns 純文字內容
   */
  private extractTextContent($: cheerio.CheerioAPI): string {
    return $.root().text();
  }

  /**
   * 計算轉換統計資訊
   * @param originalText 原始文字
   * @param convertedText 轉換後文字
   * @param startTime 開始時間
   */
  private calculateConversionStats(
    originalText: string,
    convertedText: string,
    startTime: number
  ): void {
    const endTime = Date.now();

    // 計算實際轉換的字符數
    let convertedCount = 0;
    const minLength = Math.min(originalText.length, convertedText.length);

    for (let i = 0; i < minLength; i++) {
      if (originalText[i] !== convertedText[i]) {
        convertedCount++;
      }
    }

    // 如果長度不同，也算作轉換
    if (originalText.length !== convertedText.length) {
      convertedCount += Math.abs(originalText.length - convertedText.length);
    }

    this.stats.convertedCharacters = convertedCount;
    this.stats.conversionRate =
      this.stats.totalCharacters > 0
        ? convertedCount / this.stats.totalCharacters
        : 0;
    this.stats.processingTime = Math.max(1, endTime - startTime); // 確保至少為1毫秒
    this.stats.filesProcessed = 1;
  }

  /**
   * 轉義正則表達式特殊字符
   * @param string 要轉義的字符串
   * @returns 轉義後的字符串
   */
  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 驗證轉換品質
   * @param originalText 原始文字
   * @param convertedText 轉換後文字
   * @returns 品質檢查結果
   */
  validateConversionQuality(
    originalText: string,
    convertedText: string
  ): {
    isValid: boolean;
    issues: string[];
    score: number; // 0-1之間的品質分數
  } {
    const issues: string[] = [];
    let score = 1.0;

    // 檢查長度變化是否合理 (不應該相差太多)
    const lengthDiff = Math.abs(originalText.length - convertedText.length);
    const lengthChangeRatio = lengthDiff / originalText.length;

    if (lengthChangeRatio > 0.1) {
      // 長度變化超過10%
      issues.push(
        `文字長度變化過大: ${lengthDiff} 字符 (${(lengthChangeRatio * 100).toFixed(1)}%)`
      );
      score -= 0.2;
    }

    // 檢查是否有明顯的轉換錯誤 (例如HTML標籤被破壞)
    if (originalText.includes('<') && originalText.includes('>')) {
      const originalTagCount = (originalText.match(/<[^>]+>/g) || []).length;
      const convertedTagCount = (convertedText.match(/<[^>]+>/g) || []).length;

      if (originalTagCount !== convertedTagCount) {
        issues.push(
          `HTML標籤數量不匹配: 原始 ${originalTagCount}, 轉換後 ${convertedTagCount}`
        );
        score -= 0.3;
      }
    }

    // 檢查是否有未轉換的簡體字符 (簡單檢查)
    const commonSimplifiedChars = [
      '国',
      '学',
      '会',
      '说',
      '这',
      '那',
      '来',
      '对',
      '时',
      '问',
    ];
    const remainingSimplified = commonSimplifiedChars.filter(char =>
      convertedText.includes(char)
    );

    if (remainingSimplified.length > 0) {
      issues.push(
        `可能存在未轉換的簡體字符: ${remainingSimplified.join(', ')}`
      );
      score -= 0.1 * remainingSimplified.length;
    }

    // 確保分數不低於0
    score = Math.max(0, score);

    return {
      isValid: issues.length === 0,
      issues,
      score,
    };
  }

  /**
   * 處理邊界情況和特殊字符
   * @param text 要處理的文字
   * @returns 處理後的文字
   */
  handleEdgeCases(text: string): string {
    if (!text) {
      return text;
    }

    // 處理空白字符
    let result = text;

    // 保護HTML實體
    const htmlEntities: string[] = [];
    result = result.replace(/&[a-zA-Z0-9#]+;/g, match => {
      const index = htmlEntities.length;
      htmlEntities.push(match);
      return `__HTML_ENTITY_${index}__`;
    });

    // 保護URL
    const urls: string[] = [];
    result = result.replace(/https?:\/\/[^\s<>"]+/g, match => {
      const index = urls.length;
      urls.push(match);
      return `__URL_${index}__`;
    });

    // 保護電子郵件地址
    const emails: string[] = [];
    result = result.replace(
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      match => {
        const index = emails.length;
        emails.push(match);
        return `__EMAIL_${index}__`;
      }
    );

    // 執行轉換
    result = this.converter(result);

    // 還原保護的內容
    emails.forEach((email, index) => {
      result = result.replace(`__EMAIL_${index}__`, email);
    });

    urls.forEach((url, index) => {
      result = result.replace(`__URL_${index}__`, url);
    });

    htmlEntities.forEach((entity, index) => {
      result = result.replace(`__HTML_ENTITY_${index}__`, entity);
    });

    return result;
  }
}

/**
 * 建立預設的中文轉換器實例
 * @param options 轉換選項
 * @returns ChineseConverter實例
 */
export function createChineseConverter(
  options?: ConversionOptions
): ChineseConverter {
  return new ChineseConverter(options);
}

/**
 * 快速轉換文字的便利函數
 * @param text 要轉換的文字
 * @param options 轉換選項
 * @returns 轉換結果
 */
export async function convertText(
  text: string,
  options?: ConversionOptions
): Promise<TextConversionResult> {
  const converter = createChineseConverter(options);
  return converter.convertText(text);
}

/**
 * 快速轉換HTML的便利函數
 * @param html 要轉換的HTML
 * @param options 轉換選項
 * @returns 轉換結果
 */
export async function convertHTML(
  html: string,
  options?: ConversionOptions
): Promise<TextConversionResult> {
  const converter = createChineseConverter(options);
  return converter.convertHTML(html);
}
