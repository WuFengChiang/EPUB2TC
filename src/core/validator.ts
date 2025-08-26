/**
 * EPUB檔案驗證器
 * 負責驗證EPUB檔案的格式、結構和完整性
 */

import JSZip from 'jszip';
import { readFile } from 'fs/promises';
import { EPUBContent, EPUBMetadata } from '../models/epub';
import { ConversionError, createConversionError } from '../models/conversion';

/**
 * 驗證結果
 */
export interface ValidationResult {
  /** 驗證是否通過 */
  isValid: boolean;
  /** 驗證錯誤列表 */
  errors: ConversionError[];
  /** 警告訊息列表 */
  warnings: string[];
  /** 檔案大小 (bytes) */
  fileSize: number;
  /** 是否包含加密內容 */
  hasEncryptedContent: boolean;
  /** EPUB版本 */
  epubVersion?: string;
  /** 驗證的檔案路徑 */
  filePath: string;
}

/**
 * EPUB必要檔案列表
 */
const REQUIRED_FILES = {
  /** mimetype檔案 - 必須是第一個檔案且未壓縮 */
  MIMETYPE: 'mimetype',
  /** META-INF目錄下的container.xml */
  CONTAINER: 'META-INF/container.xml',
} as const;

/**
 * EPUB MIME類型
 */
const EPUB_MIMETYPE = 'application/epub+zip';

/**
 * 檔案大小警告閾值 (100MB)
 */
const FILE_SIZE_WARNING_THRESHOLD = 100 * 1024 * 1024;

/**
 * EPUB檔案驗證器
 */
export class EPUBValidator {
  /**
   * 驗證EPUB檔案
   * @param filePath EPUB檔案路徑
   * @returns 驗證結果
   */
  async validateFile(filePath: string): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      fileSize: 0,
      hasEncryptedContent: false,
      filePath,
    };

    try {
      // 讀取檔案
      const fileBuffer = await readFile(filePath);
      result.fileSize = fileBuffer.length;

      // 檢查檔案大小
      if (result.fileSize > FILE_SIZE_WARNING_THRESHOLD) {
        result.warnings.push(
          `檔案大小 ${(result.fileSize / 1024 / 1024).toFixed(2)}MB 超過建議大小 100MB，處理時間可能較長`
        );
      }

      // 解析ZIP檔案
      const zip = await JSZip.loadAsync(fileBuffer);

      // 驗證ZIP結構
      await this.validateZipStructure(zip, result);

      // 驗證必要檔案
      await this.validateRequiredFiles(zip, result);

      // 驗證container.xml
      await this.validateContainer(zip, result);

      // 檢測加密內容
      await this.detectEncryptedContent(zip, result);

      // 如果有錯誤，標記為無效
      if (result.errors.length > 0) {
        result.isValid = false;
      }
    } catch (error) {
      result.isValid = false;
      result.errors.push(
        createConversionError(
          'VALIDATION',
          `無法讀取或解析EPUB檔案: ${error instanceof Error ? error.message : '未知錯誤'}`,
          filePath
        )
      );
    }

    return result;
  }

  /**
   * 驗證EPUB內容結構
   * @param content EPUB內容
   * @returns 驗證結果
   */
  async validateStructure(content: EPUBContent): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      fileSize: 0,
      hasEncryptedContent: false,
      filePath: 'memory',
    };

    try {
      // 驗證元數據
      if (!this.validateMetadata(content.metadata)) {
        result.errors.push(
          createConversionError('VALIDATION', '元數據格式無效')
        );
      }

      // 驗證manifest
      if (!content.manifest || content.manifest.length === 0) {
        result.errors.push(
          createConversionError('VALIDATION', 'manifest不能為空')
        );
      }

      // 驗證spine
      if (!content.spine || content.spine.length === 0) {
        result.errors.push(
          createConversionError('VALIDATION', 'spine不能為空')
        );
      }

      // 驗證spine引用的項目在manifest中存在
      for (const spineItem of content.spine) {
        const manifestItem = content.manifest.find(
          item => item.id === spineItem.idref
        );
        if (!manifestItem) {
          result.errors.push(
            createConversionError(
              'VALIDATION',
              `spine項目 "${spineItem.idref}" 在manifest中不存在`
            )
          );
        }
      }

      // 驗證檔案是否存在
      for (const manifestItem of content.manifest) {
        if (!content.files.has(manifestItem.href)) {
          result.errors.push(
            createConversionError(
              'VALIDATION',
              `manifest中的檔案 "${manifestItem.href}" 不存在`
            )
          );
        }
      }

      // 計算總檔案大小
      for (const [, buffer] of content.files) {
        result.fileSize += buffer.length;
      }

      if (result.errors.length > 0) {
        result.isValid = false;
      }
    } catch (error) {
      result.isValid = false;
      result.errors.push(
        createConversionError(
          'VALIDATION',
          `驗證EPUB結構時發生錯誤: ${error instanceof Error ? error.message : '未知錯誤'}`
        )
      );
    }

    return result;
  }

  /**
   * 驗證元數據
   * @param metadata EPUB元數據
   * @returns 是否有效
   */
  validateMetadata(metadata: EPUBMetadata): boolean {
    if (!metadata) {
      return false;
    }

    // 檢查必要字段
    const requiredFields: (keyof EPUBMetadata)[] = [
      'title',
      'author',
      'language',
      'identifier',
    ];
    for (const field of requiredFields) {
      const value = metadata[field];
      if (!value || typeof value !== 'string' || value.trim() === '') {
        return false;
      }
    }

    // 驗證語言代碼格式
    const languagePattern = /^[a-z]{2}(-[A-Z]{2})?$/;
    if (!languagePattern.test(metadata.language)) {
      return false;
    }

    return true;
  }

  /**
   * 驗證ZIP結構
   */
  private async validateZipStructure(
    zip: JSZip,
    result: ValidationResult
  ): Promise<void> {
    // 檢查是否為空的ZIP檔案
    if (Object.keys(zip.files).length === 0) {
      result.errors.push(
        createConversionError('VALIDATION', 'EPUB檔案為空或損壞')
      );
      return;
    }

    // 檢查是否有檔案名稱包含非法字符
    for (const fileName of Object.keys(zip.files)) {
      if (fileName.includes('\\') || fileName.includes('..')) {
        result.errors.push(
          createConversionError(
            'VALIDATION',
            `檔案名稱包含非法字符: ${fileName}`
          )
        );
      }
    }
  }

  /**
   * 驗證必要檔案
   */
  private async validateRequiredFiles(
    zip: JSZip,
    result: ValidationResult
  ): Promise<void> {
    // 檢查mimetype檔案
    const mimetypeFile = zip.file(REQUIRED_FILES.MIMETYPE);
    if (!mimetypeFile) {
      result.errors.push(
        createConversionError('VALIDATION', '缺少必要的mimetype檔案')
      );
    } else {
      try {
        const mimetypeContent = await mimetypeFile.async('text');
        if (mimetypeContent.trim() !== EPUB_MIMETYPE) {
          result.errors.push(
            createConversionError(
              'VALIDATION',
              `mimetype檔案內容不正確，應為 "${EPUB_MIMETYPE}"，實際為 "${mimetypeContent.trim()}"`
            )
          );
        }
      } catch (error) {
        result.errors.push(
          createConversionError(
            'VALIDATION',
            `無法讀取mimetype檔案: ${error instanceof Error ? error.message : '未知錯誤'}`
          )
        );
      }
    }

    // 檢查container.xml檔案
    const containerFile = zip.file(REQUIRED_FILES.CONTAINER);
    if (!containerFile) {
      result.errors.push(
        createConversionError(
          'VALIDATION',
          '缺少必要的META-INF/container.xml檔案'
        )
      );
    }
  }

  /**
   * 驗證container.xml檔案
   */
  private async validateContainer(
    zip: JSZip,
    result: ValidationResult
  ): Promise<void> {
    const containerFile = zip.file(REQUIRED_FILES.CONTAINER);
    if (!containerFile) {
      return; // 已在validateRequiredFiles中處理
    }

    try {
      const containerContent = await containerFile.async('text');

      // 基本XML格式檢查
      if (
        !containerContent.includes('<container') ||
        !containerContent.includes('</container>')
      ) {
        result.errors.push(
          createConversionError('VALIDATION', 'container.xml格式不正確')
        );
        return;
      }

      // 檢查是否包含rootfile元素
      if (!containerContent.includes('<rootfile')) {
        result.errors.push(
          createConversionError('VALIDATION', 'container.xml缺少rootfile元素')
        );
        return;
      }

      // 提取OPF檔案路徑
      const rootfileMatch = containerContent.match(/full-path="([^"]+)"/);
      if (!rootfileMatch || !rootfileMatch[1]) {
        result.errors.push(
          createConversionError(
            'VALIDATION',
            'container.xml中的rootfile缺少full-path屬性'
          )
        );
        return;
      }

      const opfPath = rootfileMatch[1];
      const opfFile = zip.file(opfPath);
      if (!opfFile) {
        result.errors.push(
          createConversionError(
            'VALIDATION',
            `container.xml中指定的OPF檔案不存在: ${opfPath}`
          )
        );
      } else {
        // 驗證OPF檔案基本格式
        await this.validateOPF(opfFile, result);
      }
    } catch (error) {
      result.errors.push(
        createConversionError(
          'VALIDATION',
          `驗證container.xml時發生錯誤: ${error instanceof Error ? error.message : '未知錯誤'}`
        )
      );
    }
  }

  /**
   * 驗證OPF檔案
   */
  private async validateOPF(
    opfFile: JSZip.JSZipObject,
    result: ValidationResult
  ): Promise<void> {
    try {
      const opfContent = await opfFile.async('text');

      // 檢查基本XML結構
      if (
        !opfContent.includes('<package') ||
        !opfContent.includes('</package>')
      ) {
        result.errors.push(
          createConversionError('VALIDATION', 'OPF檔案格式不正確')
        );
        return;
      }

      // 檢查必要元素
      const requiredElements = ['<metadata', '<manifest', '<spine'];
      for (const element of requiredElements) {
        if (!opfContent.includes(element)) {
          result.errors.push(
            createConversionError(
              'VALIDATION',
              `OPF檔案缺少必要元素: ${element.replace('<', '').replace('>', '')}`
            )
          );
        }
      }

      // 提取EPUB版本 (從package元素中提取)
      const versionMatch = opfContent.match(/<package[^>]+version="([^"]+)"/);
      if (versionMatch && versionMatch[1]) {
        result.epubVersion = versionMatch[1];

        // 檢查版本是否支援
        const supportedVersions = ['2.0', '3.0', '3.1', '3.2'];
        if (!supportedVersions.includes(result.epubVersion)) {
          result.warnings.push(
            `EPUB版本 ${result.epubVersion} 可能不完全支援，建議使用版本 3.0`
          );
        }
      }
    } catch (error) {
      result.errors.push(
        createConversionError(
          'VALIDATION',
          `驗證OPF檔案時發生錯誤: ${error instanceof Error ? error.message : '未知錯誤'}`
        )
      );
    }
  }

  /**
   * 檢測加密內容
   */
  private async detectEncryptedContent(
    zip: JSZip,
    result: ValidationResult
  ): Promise<void> {
    // 檢查是否存在encryption.xml檔案
    const encryptionFile = zip.file('META-INF/encryption.xml');
    if (encryptionFile) {
      result.hasEncryptedContent = true;
      result.errors.push(
        createConversionError(
          'VALIDATION',
          '檔案包含加密內容，無法處理受保護的EPUB檔案'
        )
      );
      return;
    }

    // 檢查是否存在rights.xml檔案
    const rightsFile = zip.file('META-INF/rights.xml');
    if (rightsFile) {
      result.hasEncryptedContent = true;
      result.warnings.push('檔案可能包含DRM保護，請確認是否有權限進行轉換');
    }

    // 檢查檔案是否有異常的壓縮方式（可能表示加密）
    for (const [fileName, file] of Object.entries(zip.files)) {
      if (
        !file.dir &&
        (file as any)._data &&
        (file as any)._data.compressionMethod === 99
      ) {
        result.hasEncryptedContent = true;
        result.errors.push(
          createConversionError(
            'VALIDATION',
            `檔案 ${fileName} 使用了不支援的壓縮方式，可能為加密檔案`
          )
        );
      }
    }
  }
}

/**
 * 建立空的驗證結果
 */
export function createEmptyValidationResult(
  filePath: string
): ValidationResult {
  return {
    isValid: false,
    errors: [],
    warnings: [],
    fileSize: 0,
    hasEncryptedContent: false,
    filePath,
  };
}

/**
 * 驗證ValidationResult是否有效
 */
export function validateValidationResult(
  result: any
): result is ValidationResult {
  if (!result || typeof result !== 'object') {
    return false;
  }

  // 檢查必要字段
  if (typeof result.isValid !== 'boolean') {
    return false;
  }

  if (!Array.isArray(result.errors)) {
    return false;
  }

  if (!Array.isArray(result.warnings)) {
    return false;
  }

  if (typeof result.fileSize !== 'number' || result.fileSize < 0) {
    return false;
  }

  if (typeof result.hasEncryptedContent !== 'boolean') {
    return false;
  }

  if (typeof result.filePath !== 'string') {
    return false;
  }

  return true;
}
