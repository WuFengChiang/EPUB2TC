/**
 * EPUB處理器核心
 * 負責EPUB檔案的解析、轉換和重建
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import * as cheerio from 'cheerio';
import { ChineseConverter } from './converter';
import { EPUBValidator } from './validator';
import {
  EPUBContent,
  EPUBMetadata,
  ManifestItem,
  SpineItem,
  TOCItem,
  validateEPUBContent,
} from '../models/epub';
import {
  ConversionResult,
  ConversionError,
  createEmptyConversionStats,
  createConversionError,
} from '../models/conversion';
import { Logger } from '../utils/logger';

const logger = new Logger();

/**
 * EPUB處理器類別
 */
export class EPUBProcessor {
  private converter: ChineseConverter;
  private validator: EPUBValidator;

  constructor() {
    this.converter = new ChineseConverter();
    this.validator = new EPUBValidator();
  }

  /**
   * 處理EPUB檔案的主要方法
   */
  async processFile(
    inputPath: string,
    outputPath: string
  ): Promise<ConversionResult> {
    const startTime = new Date();
    const result: ConversionResult = {
      success: false,
      inputPath,
      outputPath,
      stats: createEmptyConversionStats(),
      errors: [],
      warnings: [],
      startTime,
      endTime: new Date(),
    };

    // 臨時檔案路徑，用於錯誤恢復
    const tempOutputPath = `${outputPath}.tmp`;
    let tempFileCreated = false;

    try {
      logger.info(`開始處理EPUB檔案: ${inputPath}`);

      // 步驟1: 預檢查
      await this.preProcessCheck(inputPath, outputPath, result);
      if (!result.success && result.errors.length > 0) {
        return result;
      }

      // 步驟2: 驗證輸入檔案
      logger.debug('驗證輸入檔案...');
      const validationResult = await this.validator.validateFile(inputPath);

      // 收集驗證警告
      result.warnings.push(...validationResult.warnings);

      if (!validationResult.isValid) {
        const errorMessages = validationResult.errors
          .map(e => e.message)
          .join(', ');
        result.errors.push(
          createConversionError(
            'VALIDATION',
            `檔案驗證失敗: ${errorMessages}`,
            inputPath
          )
        );
        return result;
      }

      // 如果有加密內容，直接返回錯誤
      if (validationResult.hasEncryptedContent) {
        result.errors.push(
          createConversionError(
            'VALIDATION',
            '檔案包含加密內容，無法處理',
            inputPath
          )
        );
        return result;
      }

      logger.info(
        `檔案驗證通過 (${(validationResult.fileSize / 1024 / 1024).toFixed(2)}MB, EPUB ${validationResult.epubVersion || 'Unknown'})`
      );

      // 步驟3: 解析EPUB檔案
      logger.debug('解析EPUB檔案結構...');
      const epubContent = await this.parseEPUB(inputPath);
      if (!epubContent) {
        result.errors.push(
          createConversionError('PARSING', '無法解析EPUB檔案結構', inputPath)
        );
        return result;
      }

      logger.info(
        `EPUB解析完成，包含 ${epubContent.files.size} 個檔案，${epubContent.manifest.length} 個manifest項目`
      );

      // 步驟4: 驗證EPUB內容結構
      logger.debug('驗證EPUB內容結構...');
      const structureValidation =
        await this.validator.validateStructure(epubContent);
      result.warnings.push(...structureValidation.warnings);

      if (!structureValidation.isValid) {
        const errorMessages = structureValidation.errors
          .map(e => e.message)
          .join(', ');
        result.warnings.push(`EPUB結構驗證警告: ${errorMessages}`);
        // 不直接返回錯誤，允許繼續處理
      }

      // 步驟5: 轉換內容
      logger.debug('開始轉換內容...');
      const convertedContent = await this.convertContent(epubContent, result);

      // 合併轉換統計
      const converterStats = this.converter.getConversionStats();
      result.stats = {
        ...converterStats,
        filesProcessed: epubContent.files.size,
      };

      logger.info(
        `內容轉換完成，轉換了 ${result.stats.convertedCharacters} 個字符 (轉換率: ${(result.stats.conversionRate * 100).toFixed(1)}%)`
      );

      // 步驟6: 重建EPUB檔案到臨時位置
      logger.debug(`重建EPUB檔案到臨時位置: ${tempOutputPath}`);
      await this.rebuildEPUB(convertedContent, tempOutputPath);
      tempFileCreated = true;

      // 步驟7: 驗證輸出檔案
      logger.debug('驗證輸出檔案...');
      const outputValidation =
        await this.validator.validateFile(tempOutputPath);
      result.warnings.push(...outputValidation.warnings);

      if (!outputValidation.isValid) {
        const errorMessages = outputValidation.errors
          .map(e => e.message)
          .join(', ');
        result.warnings.push(`輸出檔案驗證警告: ${errorMessages}`);
        // 不阻止處理，但記錄警告
      }

      // 步驟8: 移動臨時檔案到最終位置
      await this.moveFileWithRetry(tempOutputPath, outputPath);
      tempFileCreated = false; // 成功移動後，臨時檔案不再存在

      // 步驟9: 最終驗證和統計
      const finalStats = await fs.stat(outputPath);
      result.success = true;
      result.endTime = new Date();
      result.stats.processingTime =
        result.endTime.getTime() - result.startTime.getTime();

      logger.info(
        `EPUB檔案處理完成: ${outputPath} (${(finalStats.size / 1024 / 1024).toFixed(2)}MB, 耗時: ${result.stats.processingTime}ms)`
      );

      // 輸出處理摘要
      this.logProcessingSummary(result);

      return result;
    } catch (error) {
      result.errors.push(
        createConversionError(
          'UNKNOWN',
          `處理過程中發生未預期錯誤: ${error instanceof Error ? error.message : String(error)}`,
          inputPath
        )
      );
      result.endTime = new Date();
      result.stats.processingTime =
        result.endTime.getTime() - result.startTime.getTime();

      logger.error(`EPUB檔案處理失敗: ${inputPath}`, error);

      // 清理臨時檔案
      if (tempFileCreated) {
        await this.cleanupTempFile(tempOutputPath);
      }

      return result;
    }
  }

  /**
   * 預處理檢查
   */
  private async preProcessCheck(
    inputPath: string,
    outputPath: string,
    result: ConversionResult
  ): Promise<void> {
    try {
      // 檢查輸入檔案是否存在
      try {
        await fs.access(inputPath);
      } catch {
        result.errors.push(
          createConversionError('IO', `輸入檔案不存在: ${inputPath}`, inputPath)
        );
        return;
      }

      // 檢查輸入檔案是否可讀
      try {
        await fs.access(inputPath, fs.constants.R_OK);
      } catch {
        result.errors.push(
          createConversionError(
            'IO',
            `無法讀取輸入檔案: ${inputPath}`,
            inputPath
          )
        );
        return;
      }

      // 檢查輸出目錄是否可寫
      const outputDir = path.dirname(outputPath);
      try {
        await fs.mkdir(outputDir, { recursive: true });
        await fs.access(outputDir, fs.constants.W_OK);
      } catch {
        result.errors.push(
          createConversionError(
            'IO',
            `無法寫入輸出目錄: ${outputDir}`,
            outputPath
          )
        );
        return;
      }

      // 檢查輸出檔案是否已存在（警告）
      try {
        await fs.access(outputPath);
        result.warnings.push(`輸出檔案已存在，將被覆蓋: ${outputPath}`);
      } catch {
        // 檔案不存在是正常的
      }

      // 檢查磁碟空間（簡單估算）
      const inputStats = await fs.stat(inputPath);
      const estimatedOutputSize = inputStats.size * 1.2; // 估算輸出檔案大小

      if (estimatedOutputSize > 1024 * 1024 * 1024) {
        // 1GB
        result.warnings.push(
          `預估輸出檔案較大 (${(estimatedOutputSize / 1024 / 1024).toFixed(2)}MB)，請確保有足夠的磁碟空間`
        );
      }

      result.success = true; // 預檢查通過
    } catch (error) {
      result.errors.push(
        createConversionError(
          'IO',
          `預檢查失敗: ${error instanceof Error ? error.message : String(error)}`,
          inputPath
        )
      );
    }
  }

  /**
   * 帶重試的檔案移動
   */
  private async moveFileWithRetry(
    sourcePath: string,
    targetPath: string,
    maxRetries: number = 3
  ): Promise<void> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // 先嘗試重命名（最快）
        await fs.rename(sourcePath, targetPath);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt === maxRetries) {
          break;
        }

        // 如果重命名失敗，嘗試複製後刪除
        try {
          await fs.copyFile(sourcePath, targetPath);
          await fs.unlink(sourcePath);
          return;
        } catch (copyError) {
          logger.warn(`檔案移動嘗試 ${attempt} 失敗，將重試`, copyError);
          // 等待一段時間後重試
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    throw new Error(
      `檔案移動失敗，已重試 ${maxRetries} 次: ${lastError?.message}`
    );
  }

  /**
   * 清理臨時檔案
   */
  private async cleanupTempFile(tempPath: string): Promise<void> {
    try {
      await fs.unlink(tempPath);
      logger.debug(`已清理臨時檔案: ${tempPath}`);
    } catch (error) {
      logger.warn(`清理臨時檔案失敗: ${tempPath}`, error);
    }
  }

  /**
   * 記錄處理摘要
   */
  private logProcessingSummary(result: ConversionResult): void {
    const summary = [
      `處理摘要:`,
      `  輸入檔案: ${result.inputPath}`,
      `  輸出檔案: ${result.outputPath}`,
      `  處理時間: ${result.stats.processingTime}ms`,
      `  總字符數: ${result.stats.totalCharacters}`,
      `  轉換字符數: ${result.stats.convertedCharacters}`,
      `  轉換率: ${(result.stats.conversionRate * 100).toFixed(1)}%`,
      `  處理檔案數: ${result.stats.filesProcessed}`,
      `  HTML檔案數: ${result.stats.htmlFilesProcessed}`,
      `  錯誤數: ${result.errors.length}`,
      `  警告數: ${result.warnings.length}`,
    ];

    logger.info(summary.join('\n'));

    if (result.warnings.length > 0) {
      logger.warn('處理警告:', result.warnings);
    }

    if (result.errors.length > 0) {
      logger.error(
        '處理錯誤:',
        result.errors.map(e => e.message)
      );
    }
  }

  /**
   * 獲取處理統計摘要
   */
  getProcessingSummary(result: ConversionResult): string {
    const processingSpeed =
      result.stats.processingTime > 0
        ? Math.round(
            result.stats.totalCharacters / (result.stats.processingTime / 1000)
          )
        : 0;

    return [
      `轉換完成！`,
      `📁 輸出檔案: ${result.outputPath}`,
      `⏱️  處理時間: ${result.stats.processingTime}ms`,
      `📊 轉換統計: ${result.stats.convertedCharacters}/${result.stats.totalCharacters} 字符 (${(result.stats.conversionRate * 100).toFixed(1)}%)`,
      `🚀 處理速度: ${processingSpeed} 字符/秒`,
      `📄 處理檔案: ${result.stats.htmlFilesProcessed}/${result.stats.filesProcessed}`,
      result.warnings.length > 0
        ? `⚠️  警告: ${result.warnings.length} 個`
        : '',
      result.errors.length > 0 ? `❌ 錯誤: ${result.errors.length} 個` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  /**
   * 解析EPUB檔案
   */
  private async parseEPUB(filePath: string): Promise<EPUBContent | null> {
    try {
      logger.debug(`開始解析EPUB檔案: ${filePath}`);

      // 讀取EPUB檔案
      const fileBuffer = await fs.readFile(filePath);
      const zip = await JSZip.loadAsync(fileBuffer);

      // 解析container.xml以找到OPF檔案
      const containerXml = await this.getFileFromZip(
        zip,
        'META-INF/container.xml'
      );
      if (!containerXml) {
        throw new Error('找不到container.xml檔案');
      }

      const opfPath = this.parseContainerXml(containerXml);
      if (!opfPath) {
        throw new Error('無法從container.xml中解析OPF檔案路徑');
      }

      // 解析OPF檔案
      const opfContent = await this.getFileFromZip(zip, opfPath);
      if (!opfContent) {
        throw new Error(`找不到OPF檔案: ${opfPath}`);
      }

      const opfData = this.parseOPF(opfContent);

      // 解析TOC檔案 (如果存在)
      let toc: TOCItem[] = [];
      const tocItem = opfData.manifest.find(
        item =>
          item.mediaType === 'application/x-dtbncx+xml' ||
          item.properties?.includes('nav')
      );

      if (tocItem) {
        const tocPath = path.posix.join(path.dirname(opfPath), tocItem.href);
        const tocContent = await this.getFileFromZip(zip, tocPath);
        if (tocContent) {
          toc = this.parseTOC(tocContent, tocItem.mediaType);
        }
      }

      // 建立檔案映射
      const files = new Map<string, Buffer>();
      zip.forEach((relativePath, file) => {
        if (!file.dir) {
          files.set(relativePath, Buffer.from(''));
        }
      });

      // 讀取所有檔案內容
      for (const [filePath] of files) {
        const fileBuffer = await this.getFileBufferFromZip(zip, filePath);
        if (fileBuffer) {
          files.set(filePath, fileBuffer);
        }
      }

      const epubContent: EPUBContent = {
        files,
        metadata: opfData.metadata,
        manifest: opfData.manifest,
        spine: opfData.spine,
        toc,
      };

      // 驗證解析結果
      if (!validateEPUBContent(epubContent)) {
        throw new Error('解析的EPUB內容結構無效');
      }

      logger.debug(`EPUB檔案解析完成，包含 ${files.size} 個檔案`);
      return epubContent;
    } catch (error) {
      logger.error(`解析EPUB檔案失敗: ${filePath}`, error);
      return null;
    }
  }

  /**
   * 從ZIP檔案中獲取指定檔案的內容（文字檔案）
   */
  private async getFileFromZip(
    zip: JSZip,
    filePath: string
  ): Promise<string | null> {
    const file = zip.file(filePath);
    if (!file) {
      return null;
    }
    return await file.async('text');
  }

  /**
   * 從ZIP檔案中獲取指定檔案的Buffer（支援二進位檔案）
   */
  private async getFileBufferFromZip(
    zip: JSZip,
    filePath: string
  ): Promise<Buffer | null> {
    const file = zip.file(filePath);
    if (!file) {
      return null;
    }

    // 根據檔案類型決定讀取方式
    const extension = path.extname(filePath).toLowerCase();
    const binaryExtensions = [
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.svg',
      '.webp',
      '.bmp',
      '.tiff',
      '.mp3',
      '.mp4',
      '.avi',
      '.mov',
      '.wav',
      '.ogg',
      '.pdf',
      '.zip',
      '.rar',
      '.7z',
      '.ttf',
      '.otf',
      '.woff',
      '.woff2',
    ];

    if (binaryExtensions.includes(extension)) {
      // 二進位檔案使用nodebuffer
      return await file.async('nodebuffer');
    } else {
      // 文字檔案使用text然後轉換為Buffer
      const textContent = await file.async('text');
      return Buffer.from(textContent, 'utf-8');
    }
  }

  /**
   * 解析container.xml檔案
   */
  private parseContainerXml(content: string): string | null {
    try {
      const $ = cheerio.load(content, { xmlMode: true });
      const rootfile = $('rootfile').first();
      return rootfile.attr('full-path') || null;
    } catch (error) {
      logger.error('解析container.xml失敗', error);
      return null;
    }
  }

  /**
   * 解析OPF檔案
   */
  private parseOPF(content: string): {
    metadata: EPUBMetadata;
    manifest: ManifestItem[];
    spine: SpineItem[];
  } {
    const $ = cheerio.load(content, { xmlMode: true });

    // 解析metadata
    const publisherText = $('metadata publisher').first().text();
    const descriptionText = $('metadata description').first().text();
    const dateText = $('metadata date').first().text();
    const rightsText = $('metadata rights').first().text();

    const metadata: EPUBMetadata = {
      title: $('metadata title').first().text() || 'Unknown Title',
      author: $('metadata creator').first().text() || 'Unknown Author',
      language: $('metadata language').first().text() || 'zh-CN',
      identifier: $('metadata identifier').first().text() || 'unknown',
      ...(publisherText && { publisher: publisherText }),
      ...(descriptionText && { description: descriptionText }),
      ...(dateText && { date: dateText }),
      ...(rightsText && { rights: rightsText }),
    };

    // 解析manifest
    const manifest: ManifestItem[] = [];
    $('manifest item').each((_, element) => {
      const $item = $(element);
      const propertiesAttr = $item.attr('properties');
      const item: ManifestItem = {
        id: $item.attr('id') || '',
        href: $item.attr('href') || '',
        mediaType: $item.attr('media-type') || '',
        ...(propertiesAttr && { properties: propertiesAttr }),
      };
      manifest.push(item);
    });

    // 解析spine
    const spine: SpineItem[] = [];
    $('spine itemref').each((_, element) => {
      const $item = $(element);
      const propertiesAttr = $item.attr('properties');
      const linearAttr = $item.attr('linear');
      const item: SpineItem = {
        idref: $item.attr('idref') || '',
        ...(linearAttr !== undefined && { linear: linearAttr !== 'no' }),
        ...(propertiesAttr && { properties: propertiesAttr }),
      };
      spine.push(item);
    });

    return { metadata, manifest, spine };
  }

  /**
   * 解析TOC檔案
   */
  private parseTOC(content: string, mediaType: string): TOCItem[] {
    const toc: TOCItem[] = [];

    try {
      const $ = cheerio.load(content, { xmlMode: true });

      if (mediaType === 'application/x-dtbncx+xml') {
        // 解析NCX格式的TOC
        $('navMap navPoint').each((_, element) => {
          const $navPoint = $(element);
          const item: TOCItem = {
            title: $navPoint.find('navLabel text').first().text() || '',
            href: $navPoint.find('content').first().attr('src') || '',
            playOrder: parseInt($navPoint.attr('playOrder') || '0', 10),
          };
          toc.push(item);
        });
      } else {
        // 解析HTML5 nav格式的TOC
        $('nav[epub\\:type="toc"] ol li').each((_, element) => {
          const $li = $(element);
          const $link = $li.find('a').first();
          if ($link.length > 0) {
            const item: TOCItem = {
              title: $link.text() || '',
              href: $link.attr('href') || '',
            };
            toc.push(item);
          }
        });
      }
    } catch (error) {
      logger.error('解析TOC檔案失敗', error);
    }

    return toc;
  }

  /**
   * 轉換EPUB內容
   */
  private async convertContent(
    epubContent: EPUBContent,
    result: ConversionResult
  ): Promise<EPUBContent> {
    logger.debug('開始轉換EPUB內容');

    const convertedContent: EPUBContent = {
      ...epubContent,
      files: new Map(epubContent.files),
      metadata: { ...epubContent.metadata },
      manifest: [...epubContent.manifest],
      spine: [...epubContent.spine],
      toc: [...epubContent.toc],
    };

    // 更新語言標籤為繁體中文
    convertedContent.metadata.language = 'zh-TW';

    // 轉換元數據中的文字內容
    await this.convertMetadata(convertedContent.metadata, result);

    // 轉換TOC中的文字內容
    await this.convertTOC(convertedContent.toc, result);

    // 檢查並記錄所有檔案的處理狀態
    const allFiles = Array.from(epubContent.files.keys());
    const manifestFiles = epubContent.manifest.map(item => item.href);

    logger.debug(
      `總檔案數: ${allFiles.length}, Manifest項目數: ${manifestFiles.length}`
    );

    // 檢查是否有檔案不在manifest中
    const unmatchedFiles = allFiles.filter(filePath => {
      return !this.findManifestItem(filePath, epubContent.manifest);
    });

    if (unmatchedFiles.length > 0) {
      logger.warn(
        `發現 ${unmatchedFiles.length} 個檔案不在manifest中:`,
        unmatchedFiles
      );
      result.warnings.push(
        `發現 ${unmatchedFiles.length} 個檔案不在manifest中，將保持原樣: ${unmatchedFiles.join(', ')}`
      );
    }

    // 轉換檔案內容
    let processedFiles = 0;
    let preservedFiles = 0;

    for (const [filePath, fileBuffer] of epubContent.files) {
      const manifestItem = this.findManifestItem(
        filePath,
        epubContent.manifest
      );

      if (manifestItem && this.isTextContent(manifestItem.mediaType)) {
        const originalContent = fileBuffer.toString('utf-8');

        try {
          if (
            manifestItem.mediaType === 'application/xhtml+xml' ||
            manifestItem.mediaType === 'text/html'
          ) {
            // 轉換HTML內容
            const conversionResult =
              await this.converter.convertHTML(originalContent);
            convertedContent.files.set(
              filePath,
              Buffer.from(conversionResult.convertedText, 'utf-8')
            );

            // 收集轉換錯誤和警告
            result.errors.push(...conversionResult.errors);
            result.warnings.push(...conversionResult.warnings);

            processedFiles++;
            logger.debug(`已轉換HTML檔案: ${filePath}`);
          } else if (manifestItem.mediaType === 'text/css') {
            // 轉換CSS檔案中的註釋和字體名稱
            const conversionResult = await this.convertCSS(originalContent);
            convertedContent.files.set(
              filePath,
              Buffer.from(conversionResult.convertedText, 'utf-8')
            );

            result.errors.push(...conversionResult.errors);
            result.warnings.push(...conversionResult.warnings);

            processedFiles++;
            logger.debug(`已轉換CSS檔案: ${filePath}`);
          } else if (manifestItem.mediaType === 'application/x-dtbncx+xml') {
            // 轉換NCX檔案
            const conversionResult = await this.convertNCX(originalContent);
            convertedContent.files.set(
              filePath,
              Buffer.from(conversionResult.convertedText, 'utf-8')
            );

            result.errors.push(...conversionResult.errors);
            result.warnings.push(...conversionResult.warnings);

            processedFiles++;
            logger.debug(`已轉換NCX檔案: ${filePath}`);
          } else {
            // 轉換其他純文字內容
            const conversionResult =
              await this.converter.convertText(originalContent);
            convertedContent.files.set(
              filePath,
              Buffer.from(conversionResult.convertedText, 'utf-8')
            );

            result.errors.push(...conversionResult.errors);
            result.warnings.push(...conversionResult.warnings);

            processedFiles++;
            logger.debug(`已轉換文字檔案: ${filePath}`);
          }
        } catch (error) {
          result.warnings.push(
            `轉換檔案 ${filePath} 時發生錯誤: ${error instanceof Error ? error.message : String(error)}`
          );
          logger.warn(`轉換檔案失敗: ${filePath}`, error);
        }
      } else {
        // 非文字檔案（圖片、媒體等）或不在manifest中的檔案直接複製，保持完整性
        preservedFiles++;
        const fileType =
          manifestItem?.mediaType || this.guessMediaType(filePath);
        logger.debug(`保持檔案不變: ${filePath} (${fileType})`);

        // 特別記錄圖片檔案
        if (fileType.startsWith('image/')) {
          logger.debug(
            `保留圖片檔案: ${filePath} (${(fileBuffer.length / 1024).toFixed(1)}KB)`
          );
        }
      }
    }

    // 更新OPF檔案中的語言標籤
    await this.updateOPFLanguage(convertedContent, result);

    logger.info(
      `EPUB內容轉換完成 - 轉換: ${processedFiles} 個文字檔案, 保留: ${preservedFiles} 個檔案`
    );
    return convertedContent;
  }

  /**
   * 轉換元數據中的文字內容
   */
  private async convertMetadata(
    metadata: EPUBMetadata,
    result: ConversionResult
  ): Promise<void> {
    try {
      // 轉換標題
      if (metadata.title) {
        const titleResult = await this.converter.convertText(metadata.title);
        metadata.title = titleResult.convertedText;
        result.errors.push(...titleResult.errors);
        result.warnings.push(...titleResult.warnings);
      }

      // 轉換作者
      if (metadata.author) {
        const authorResult = await this.converter.convertText(metadata.author);
        metadata.author = authorResult.convertedText;
        result.errors.push(...authorResult.errors);
        result.warnings.push(...authorResult.warnings);
      }

      // 轉換出版商
      if (metadata.publisher) {
        const publisherResult = await this.converter.convertText(
          metadata.publisher
        );
        metadata.publisher = publisherResult.convertedText;
        result.errors.push(...publisherResult.errors);
        result.warnings.push(...publisherResult.warnings);
      }

      // 轉換描述
      if (metadata.description) {
        const descriptionResult = await this.converter.convertText(
          metadata.description
        );
        metadata.description = descriptionResult.convertedText;
        result.errors.push(...descriptionResult.errors);
        result.warnings.push(...descriptionResult.warnings);
      }

      // 轉換版權資訊
      if (metadata.rights) {
        const rightsResult = await this.converter.convertText(metadata.rights);
        metadata.rights = rightsResult.convertedText;
        result.errors.push(...rightsResult.errors);
        result.warnings.push(...rightsResult.warnings);
      }

      logger.debug('元數據轉換完成');
    } catch (error) {
      result.warnings.push(
        `轉換元數據時發生錯誤: ${error instanceof Error ? error.message : String(error)}`
      );
      logger.warn('轉換元數據失敗', error);
    }
  }

  /**
   * 轉換TOC中的文字內容
   */
  private async convertTOC(
    toc: TOCItem[],
    result: ConversionResult
  ): Promise<void> {
    try {
      for (const item of toc) {
        if (item.title) {
          const titleResult = await this.converter.convertText(item.title);
          item.title = titleResult.convertedText;
          result.errors.push(...titleResult.errors);
          result.warnings.push(...titleResult.warnings);
        }

        // 遞歸處理子項目
        if (item.children && item.children.length > 0) {
          await this.convertTOC(item.children, result);
        }
      }

      logger.debug('TOC轉換完成');
    } catch (error) {
      result.warnings.push(
        `轉換TOC時發生錯誤: ${error instanceof Error ? error.message : String(error)}`
      );
      logger.warn('轉換TOC失敗', error);
    }
  }

  /**
   * 轉換CSS檔案內容
   */
  private async convertCSS(cssContent: string): Promise<{
    convertedText: string;
    errors: ConversionError[];
    warnings: string[];
  }> {
    const errors: ConversionError[] = [];
    const warnings: string[] = [];

    try {
      // 轉換CSS註釋中的中文
      let convertedCSS = cssContent;

      // 匹配CSS註釋 /* ... */
      const commentRegex = /\/\*[\s\S]*?\*\//g;
      const comments = cssContent.match(commentRegex) || [];

      for (const comment of comments) {
        const commentText = comment.slice(2, -2).trim(); // 移除 /* 和 */
        if (commentText) {
          const conversionResult =
            await this.converter.convertText(commentText);
          const convertedComment = `/* ${conversionResult.convertedText} */`;
          convertedCSS = convertedCSS.replace(comment, convertedComment);

          errors.push(...conversionResult.errors);
          warnings.push(...conversionResult.warnings);
        }
      }

      // 轉換字體名稱中的中文（如果有的話）
      const fontFamilyRegex = /font-family\s*:\s*[^;]+;/g;
      const fontFamilies = cssContent.match(fontFamilyRegex) || [];

      for (const fontFamily of fontFamilies) {
        const conversionResult = await this.converter.convertText(fontFamily);
        convertedCSS = convertedCSS.replace(
          fontFamily,
          conversionResult.convertedText
        );

        errors.push(...conversionResult.errors);
        warnings.push(...conversionResult.warnings);
      }

      return { convertedText: convertedCSS, errors, warnings };
    } catch (error) {
      errors.push(
        createConversionError(
          'CONVERSION',
          `CSS轉換失敗: ${error instanceof Error ? error.message : String(error)}`
        )
      );
      return { convertedText: cssContent, errors, warnings };
    }
  }

  /**
   * 轉換NCX檔案內容
   */
  private async convertNCX(ncxContent: string): Promise<{
    convertedText: string;
    errors: ConversionError[];
    warnings: string[];
  }> {
    const errors: ConversionError[] = [];
    const warnings: string[] = [];

    try {
      const $ = cheerio.load(ncxContent, { xmlMode: true });

      // 轉換docTitle
      const docTitle = $('docTitle text');
      if (docTitle.length > 0) {
        const titleText = docTitle.text();
        if (titleText) {
          const conversionResult = await this.converter.convertText(titleText);
          docTitle.text(conversionResult.convertedText);
          errors.push(...conversionResult.errors);
          warnings.push(...conversionResult.warnings);
        }
      }

      // 轉換navLabel中的text
      const navLabels = $('navLabel text').toArray();
      for (const element of navLabels) {
        const $element = $(element);
        const text = $element.text();
        if (text) {
          const conversionResult = await this.converter.convertText(text);
          $element.text(conversionResult.convertedText);
          errors.push(...conversionResult.errors);
          warnings.push(...conversionResult.warnings);
        }
      }

      return { convertedText: $.html(), errors, warnings };
    } catch (error) {
      errors.push(
        createConversionError(
          'PARSING',
          `NCX解析或轉換失敗: ${error instanceof Error ? error.message : String(error)}`
        )
      );
      return { convertedText: ncxContent, errors, warnings };
    }
  }

  /**
   * 更新OPF檔案中的語言標籤
   */
  private async updateOPFLanguage(
    epubContent: EPUBContent,
    result: ConversionResult
  ): Promise<void> {
    try {
      // 找到OPF檔案 - 檢查多種可能的媒體類型
      let opfItem = epubContent.manifest.find(
        item => item.mediaType === 'application/oebps-package+xml'
      );

      if (!opfItem) {
        // 嘗試其他可能的OPF媒體類型
        opfItem = epubContent.manifest.find(
          item =>
            item.href.endsWith('.opf') ||
            item.href === 'content.opf' ||
            item.mediaType.includes('opf')
        );
      }

      if (!opfItem) {
        // 直接查找content.opf檔案
        const opfFiles = Array.from(epubContent.files.keys()).filter(
          path => path.endsWith('.opf') || path === 'content.opf'
        );

        if (opfFiles.length > 0) {
          const opfPath = opfFiles[0];
          if (opfPath) {
            const opfBuffer = epubContent.files.get(opfPath);
            if (opfBuffer) {
              await this.updateOPFContent(
                opfPath,
                opfBuffer,
                epubContent,
                result
              );
              return;
            }
          }
        }

        result.warnings.push('找不到OPF檔案，無法更新語言標籤');
        return;
      }

      const opfBuffer = epubContent.files.get(opfItem.href);
      if (!opfBuffer) {
        result.warnings.push(`找不到OPF檔案內容: ${opfItem.href}`);
        return;
      }

      await this.updateOPFContent(opfItem.href, opfBuffer, epubContent, result);
    } catch (error) {
      result.warnings.push(
        `更新OPF語言標籤時發生錯誤: ${error instanceof Error ? error.message : String(error)}`
      );
      logger.warn('更新OPF語言標籤失敗', error);
    }
  }

  /**
   * 更新OPF檔案內容
   */
  private async updateOPFContent(
    opfPath: string,
    opfBuffer: Buffer,
    epubContent: EPUBContent,
    result: ConversionResult
  ): Promise<void> {
    const opfContent = opfBuffer.toString('utf-8');
    const $ = cheerio.load(opfContent, { xmlMode: true });

    // 更新language元素
    const languageElement = $('metadata language, dc\\:language');
    if (languageElement.length > 0) {
      languageElement.text('zh-TW');
    } else {
      // 如果沒有language元素，添加一個
      const metadata = $('metadata');
      if (metadata.length > 0) {
        metadata.append('<dc:language>zh-TW</dc:language>');
      }
    }

    // 轉換metadata中的其他文字內容
    const titleElement = $('metadata title, dc\\:title');
    if (titleElement.length > 0 && titleElement.text()) {
      const conversionResult = await this.converter.convertText(
        titleElement.text()
      );
      titleElement.text(conversionResult.convertedText);
      result.errors.push(...conversionResult.errors);
      result.warnings.push(...conversionResult.warnings);
    }

    const creatorElement = $('metadata creator, dc\\:creator');
    if (creatorElement.length > 0 && creatorElement.text()) {
      const conversionResult = await this.converter.convertText(
        creatorElement.text()
      );
      creatorElement.text(conversionResult.convertedText);
      result.errors.push(...conversionResult.errors);
      result.warnings.push(...conversionResult.warnings);
    }

    const publisherElement = $('metadata publisher, dc\\:publisher');
    if (publisherElement.length > 0 && publisherElement.text()) {
      const conversionResult = await this.converter.convertText(
        publisherElement.text()
      );
      publisherElement.text(conversionResult.convertedText);
      result.errors.push(...conversionResult.errors);
      result.warnings.push(...conversionResult.warnings);
    }

    const descriptionElement = $('metadata description, dc\\:description');
    if (descriptionElement.length > 0 && descriptionElement.text()) {
      const conversionResult = await this.converter.convertText(
        descriptionElement.text()
      );
      descriptionElement.text(conversionResult.convertedText);
      result.errors.push(...conversionResult.errors);
      result.warnings.push(...conversionResult.warnings);
    }

    // 更新檔案內容
    const updatedOPF = $.html();
    epubContent.files.set(opfPath, Buffer.from(updatedOPF, 'utf-8'));

    logger.debug('OPF檔案語言標籤更新完成');
  }

  /**
   * 判斷是否為文字內容
   */
  private isTextContent(mediaType: string): boolean {
    const textTypes = [
      'application/xhtml+xml',
      'text/html',
      'text/css',
      'text/plain',
      'application/x-dtbncx+xml',
    ];
    return textTypes.includes(mediaType);
  }

  /**
   * 尋找檔案對應的manifest項目，使用更靈活的匹配邏輯
   */
  private findManifestItem(
    filePath: string,
    manifest: ManifestItem[]
  ): ManifestItem | undefined {
    // 1. 直接匹配
    let manifestItem = manifest.find(item => item.href === filePath);
    if (manifestItem) return manifestItem;

    // 2. 處理相對路徑 - 移除目錄前綴
    const normalizedFilePath = filePath.replace(/^[^/]+\//, '');
    manifestItem = manifest.find(item => item.href === normalizedFilePath);
    if (manifestItem) return manifestItem;

    // 3. 處理manifest中的相對路徑
    manifestItem = manifest.find(item => {
      const normalizedHref = item.href.replace(/^[^/]+\//, '');
      return (
        normalizedHref === filePath || normalizedHref === normalizedFilePath
      );
    });
    if (manifestItem) return manifestItem;

    // 4. 檔案名匹配
    const fileName = filePath.split('/').pop();
    if (fileName) {
      manifestItem = manifest.find(item => {
        const hrefFileName = item.href.split('/').pop();
        return hrefFileName === fileName;
      });
      if (manifestItem) return manifestItem;
    }

    // 5. 更寬鬆的路徑匹配 - 處理不同的目錄結構
    manifestItem = manifest.find(item => {
      const itemPath = item.href.toLowerCase();
      const searchPath = filePath.toLowerCase();

      // 檢查是否包含相同的檔案名
      const itemFileName = itemPath.split('/').pop();
      const searchFileName = searchPath.split('/').pop();

      return itemFileName === searchFileName;
    });

    return manifestItem;
  }

  /**
   * 根據檔案路徑猜測媒體類型
   */
  private guessMediaType(filePath: string): string {
    const extension = path.extname(filePath).toLowerCase();

    const mimeTypes: { [key: string]: string } = {
      '.html': 'text/html',
      '.xhtml': 'application/xhtml+xml',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.xml': 'application/xml',
      '.txt': 'text/plain',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.webp': 'image/webp',
      '.mp3': 'audio/mpeg',
      '.mp4': 'video/mp4',
      '.pdf': 'application/pdf',
      '.epub': 'application/epub+zip',
      '.opf': 'application/oebps-package+xml',
      '.ncx': 'application/x-dtbncx+xml',
    };

    return mimeTypes[extension] || 'application/octet-stream';
  }

  /**
   * 判斷是否為封面圖
   */
  private isCoverImage(filePath: string, epubContent: EPUBContent): boolean {
    const fileName = filePath.toLowerCase();
    const baseName = path.basename(fileName, path.extname(fileName));

    // 常見的封面圖檔案名模式
    const coverPatterns = [
      'cover',
      'cover-image',
      'coverimage',
      'front-cover',
      'frontcover',
      'book-cover',
      'bookcover',
      'title-page',
      'titlepage',
    ];

    // 檢查檔案名是否符合封面圖模式
    if (coverPatterns.some(pattern => baseName.includes(pattern))) {
      return true;
    }

    // 檢查manifest中是否有cover屬性
    const manifestItem = this.findManifestItem(filePath, epubContent.manifest);
    if (manifestItem?.properties?.includes('cover-image')) {
      return true;
    }

    // 檢查是否在metadata中被標記為封面
    const coverMetaItem = epubContent.manifest.find(
      item => item.properties?.includes('cover-image') && item.href === filePath
    );

    return !!coverMetaItem;
  }

  /**
   * 重建EPUB檔案
   */
  private async rebuildEPUB(
    epubContent: EPUBContent,
    outputPath: string
  ): Promise<void> {
    logger.debug(`開始重建EPUB檔案: ${outputPath}`);

    try {
      const zip = new JSZip();

      // 步驟1: 添加mimetype檔案 (必須是第一個且不壓縮)
      zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

      // 步驟2: 確保META-INF目錄和container.xml存在
      await this.ensureContainerXML(epubContent, zip);

      // 步驟3: 按照EPUB 3.0標準順序添加檔案
      const fileOrder = this.getOptimalFileOrder(epubContent);

      for (const filePath of fileOrder) {
        const fileBuffer = epubContent.files.get(filePath);
        if (fileBuffer && filePath !== 'mimetype') {
          // 根據檔案類型設定適當的壓縮級別
          const compressionLevel = this.getCompressionLevel(filePath);
          zip.file(filePath, fileBuffer, {
            compression: 'DEFLATE',
            compressionOptions: { level: compressionLevel },
          });
        }
      }

      // 步驟4: 添加任何遺漏的檔案
      const missingFiles: string[] = [];
      for (const [filePath, fileBuffer] of epubContent.files) {
        if (filePath !== 'mimetype' && !fileOrder.includes(filePath)) {
          const compressionLevel = this.getCompressionLevel(filePath);
          zip.file(filePath, fileBuffer, {
            compression: 'DEFLATE',
            compressionOptions: { level: compressionLevel },
          });
          missingFiles.push(filePath);
          logger.debug(
            `添加遺漏的檔案: ${filePath} (${this.guessMediaType(filePath)})`
          );
        }
      }

      if (missingFiles.length > 0) {
        logger.info(`添加了 ${missingFiles.length} 個遺漏的檔案到EPUB中`);
      }

      // 步驟5: 生成ZIP檔案，確保符合EPUB標準
      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }, // 平衡壓縮率和速度
        streamFiles: true, // 對大檔案使用串流處理
        platform: 'UNIX', // 確保跨平台相容性
      });

      // 步驟6: 確保輸出目錄存在
      const outputDir = path.dirname(outputPath);
      await fs.mkdir(outputDir, { recursive: true });

      // 步驟7: 寫入檔案
      await fs.writeFile(outputPath, zipBuffer);

      // 步驟8: 驗證重建後的檔案
      await this.validateRebuiltFile(outputPath);

      logger.info(
        `EPUB檔案重建完成: ${outputPath} (${(zipBuffer.length / 1024 / 1024).toFixed(2)}MB)`
      );
    } catch (error) {
      logger.error(`重建EPUB檔案失敗: ${outputPath}`, error);
      throw error;
    }
  }

  /**
   * 確保container.xml檔案存在且格式正確
   */
  private async ensureContainerXML(
    epubContent: EPUBContent,
    zip: JSZip
  ): Promise<void> {
    const containerPath = 'META-INF/container.xml';
    let containerContent = epubContent.files
      .get(containerPath)
      ?.toString('utf-8');

    if (!containerContent) {
      // 如果沒有container.xml，創建一個基本的
      const opfItem = epubContent.manifest.find(
        item => item.mediaType === 'application/oebps-package+xml'
      );

      const opfPath = opfItem?.href || 'content.opf';

      containerContent = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="${opfPath}" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

      logger.debug('創建了新的container.xml檔案');
    }

    // 確保container.xml格式正確
    try {
      const $ = cheerio.load(containerContent, { xmlMode: true });

      // 檢查並修正基本結構
      if (!$('container').length) {
        throw new Error('container.xml格式不正確');
      }

      // 確保有正確的命名空間
      const container = $('container');
      if (!container.attr('xmlns')) {
        container.attr(
          'xmlns',
          'urn:oasis:names:tc:opendocument:xmlns:container'
        );
      }

      containerContent = $.html();
    } catch (error) {
      logger.warn('container.xml格式驗證失敗，使用原始內容', error);
    }

    zip.file(containerPath, containerContent);
  }

  /**
   * 獲取最佳的檔案順序以符合EPUB標準
   */
  private getOptimalFileOrder(epubContent: EPUBContent): string[] {
    const fileOrder: string[] = [];
    const processedFiles = new Set<string>();

    // 1. META-INF檔案
    const metaInfFiles = Array.from(epubContent.files.keys())
      .filter(path => path.startsWith('META-INF/'))
      .sort();
    fileOrder.push(...metaInfFiles);
    metaInfFiles.forEach(file => processedFiles.add(file));

    // 2. OPF檔案
    const opfItem = epubContent.manifest.find(
      item => item.mediaType === 'application/oebps-package+xml'
    );
    if (opfItem && !processedFiles.has(opfItem.href)) {
      fileOrder.push(opfItem.href);
      processedFiles.add(opfItem.href);
    }

    // 3. NCX檔案
    const ncxItem = epubContent.manifest.find(
      item => item.mediaType === 'application/x-dtbncx+xml'
    );
    if (ncxItem && !processedFiles.has(ncxItem.href)) {
      fileOrder.push(ncxItem.href);
      processedFiles.add(ncxItem.href);
    }

    // 4. 按spine順序添加內容檔案
    for (const spineItem of epubContent.spine) {
      const manifestItem = epubContent.manifest.find(
        item => item.id === spineItem.idref
      );
      if (manifestItem && !processedFiles.has(manifestItem.href)) {
        fileOrder.push(manifestItem.href);
        processedFiles.add(manifestItem.href);
      }
    }

    // 5. CSS檔案
    const cssFiles = epubContent.manifest
      .filter(item => item.mediaType === 'text/css')
      .map(item => item.href)
      .filter(href => !processedFiles.has(href));
    fileOrder.push(...cssFiles);
    cssFiles.forEach(file => processedFiles.add(file));

    // 6. 圖片和媒體檔案（優先處理封面圖）
    const mediaFiles = epubContent.manifest
      .filter(
        item =>
          item.mediaType.startsWith('image/') ||
          item.mediaType.startsWith('audio/') ||
          item.mediaType.startsWith('video/')
      )
      .map(item => item.href)
      .filter(href => !processedFiles.has(href));

    // 將封面圖排在前面
    const sortedMediaFiles = mediaFiles.sort((a, b) => {
      const aIsCover = this.isCoverImage(a, epubContent);
      const bIsCover = this.isCoverImage(b, epubContent);

      if (aIsCover && !bIsCover) return -1;
      if (!aIsCover && bIsCover) return 1;
      return a.localeCompare(b); // 其他按字母順序
    });

    fileOrder.push(...sortedMediaFiles);
    sortedMediaFiles.forEach(file => processedFiles.add(file));

    // 7. 其他檔案
    const otherFiles = Array.from(epubContent.files.keys())
      .filter(path => !processedFiles.has(path) && path !== 'mimetype')
      .sort();
    fileOrder.push(...otherFiles);

    return fileOrder;
  }

  /**
   * 根據檔案類型獲取適當的壓縮級別
   */
  private getCompressionLevel(filePath: string): number {
    const extension = path.extname(filePath).toLowerCase();

    // 圖片和媒體檔案已經壓縮，使用較低的壓縮級別
    if (
      ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.mp4', '.webp'].includes(
        extension
      )
    ) {
      return 1;
    }

    // 文字檔案使用較高的壓縮級別
    if (
      ['.html', '.xhtml', '.css', '.xml', '.txt', '.js'].includes(extension)
    ) {
      return 9;
    }

    // 其他檔案使用中等壓縮級別
    return 6;
  }

  /**
   * 驗證重建後的檔案
   */
  private async validateRebuiltFile(filePath: string): Promise<void> {
    try {
      // 基本檔案存在性檢查
      const stats = await fs.stat(filePath);
      if (stats.size === 0) {
        throw new Error('重建的檔案大小為0');
      }

      // 嘗試重新讀取ZIP檔案以驗證完整性
      const fileBuffer = await fs.readFile(filePath);
      const zip = await JSZip.loadAsync(fileBuffer);

      // 檢查必要檔案
      if (!zip.file('mimetype')) {
        throw new Error('重建的檔案缺少mimetype');
      }

      if (!zip.file('META-INF/container.xml')) {
        throw new Error('重建的檔案缺少container.xml');
      }

      // 統計重建後的檔案數量
      const rebuiltFileCount = Object.keys(zip.files).length;
      logger.debug(`重建檔案包含 ${rebuiltFileCount} 個檔案`);

      // 檢查圖片檔案
      const imageFiles = Object.keys(zip.files).filter(fileName => {
        const extension = path.extname(fileName).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'].includes(
          extension
        );
      });

      if (imageFiles.length > 0) {
        logger.debug(
          `重建檔案包含 ${imageFiles.length} 個圖片檔案: ${imageFiles.join(', ')}`
        );
      }

      logger.debug(
        `重建檔案驗證通過: ${filePath} (${(stats.size / 1024 / 1024).toFixed(2)}MB)`
      );
    } catch (error) {
      logger.error(`重建檔案驗證失敗: ${filePath}`, error);
      throw new Error(
        `重建的EPUB檔案無效: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
