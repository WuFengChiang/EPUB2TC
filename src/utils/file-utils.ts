import { promises as fs } from 'fs';
import { resolve, dirname, basename, extname, isAbsolute, join } from 'path';
import { access, constants } from 'fs';
import { promisify } from 'util';
import { createChineseConverter } from '../core/converter';

const accessAsync = promisify(access);

/**
 * File utility functions for EPUB processing
 */
export class FileUtils {
  /**
   * Check if a file exists and is accessible
   */
  static async fileExists(filePath: string): Promise<boolean> {
    try {
      await accessAsync(filePath, constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if a file is readable
   */
  static async isReadable(filePath: string): Promise<boolean> {
    try {
      await accessAsync(filePath, constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if a file is writable
   */
  static async isWritable(filePath: string): Promise<boolean> {
    try {
      await accessAsync(filePath, constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file size in bytes
   */
  static async getFileSize(filePath: string): Promise<number> {
    try {
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch (error) {
      throw new Error(`Failed to get file size for ${filePath}: ${error}`);
    }
  }

  /**
   * Check if file size exceeds the warning threshold (100MB)
   */
  static async isLargeFile(
    filePath: string,
    thresholdMB: number = 100
  ): Promise<boolean> {
    const size = await this.getFileSize(filePath);
    const thresholdBytes = thresholdMB * 1024 * 1024;
    return size > thresholdBytes;
  }

  /**
   * Resolve path to absolute path
   * Handles both relative and absolute paths
   */
  static resolvePath(inputPath: string, basePath?: string): string {
    if (isAbsolute(inputPath)) {
      return resolve(inputPath);
    }

    const base = basePath || process.cwd();
    return resolve(base, inputPath);
  }

  /**
   * Ensure directory exists, create if it doesn't
   */
  static async ensureDirectory(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to create directory ${dirPath}: ${error}`);
    }
  }

  /**
   * Generate output file path with suffix if not specified
   */
  static async generateOutputPath(
    inputPath: string,
    outputPath?: string,
    suffix: string = '_tc'
  ): Promise<string> {
    if (outputPath) {
      return this.resolvePath(outputPath);
    }

    const resolvedInput = this.resolvePath(inputPath);
    const dir = dirname(resolvedInput);
    const name = basename(resolvedInput, extname(resolvedInput));
    const ext = extname(resolvedInput);

    // 將檔案名稱轉換為繁體中文
    let convertedName = name;
    try {
      const converter = createChineseConverter();
      const conversionResult = await converter.convertText(name);
      convertedName = conversionResult.convertedText;
    } catch (error) {
      // 如果轉換失敗，使用原始檔案名稱
      console.warn(
        `檔案名稱轉換失敗，使用原始名稱: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    return join(dir, `${convertedName}${suffix}${ext}`);
  }

  /**
   * Validate EPUB file extension
   */
  static isEpubFile(filePath: string): boolean {
    return extname(filePath).toLowerCase() === '.epub';
  }

  /**
   * Get file extension
   */
  static getFileExtension(filePath: string): string {
    return extname(filePath).toLowerCase();
  }

  /**
   * Get filename without extension
   */
  static getFileNameWithoutExtension(filePath: string): string {
    return basename(filePath, extname(filePath));
  }

  /**
   * Check if output file already exists
   */
  static async outputFileExists(outputPath: string): Promise<boolean> {
    return this.fileExists(outputPath);
  }

  /**
   * Validate file path and check basic requirements
   */
  static async validateInputFile(filePath: string): Promise<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    const resolvedPath = this.resolvePath(filePath);

    // Check if file exists
    if (!(await this.fileExists(resolvedPath))) {
      errors.push(`File does not exist: ${resolvedPath}`);
      return { valid: false, errors, warnings };
    }

    // Check if file is readable
    if (!(await this.isReadable(resolvedPath))) {
      errors.push(`File is not readable: ${resolvedPath}`);
    }

    // Check if it's an EPUB file
    if (!this.isEpubFile(resolvedPath)) {
      errors.push(`File is not an EPUB file: ${resolvedPath}`);
    }

    // Check file size and warn if large
    try {
      if (await this.isLargeFile(resolvedPath)) {
        const sizeMB = Math.round(
          (await this.getFileSize(resolvedPath)) / (1024 * 1024)
        );
        warnings.push(
          `Large file detected (${sizeMB}MB). Processing may take longer.`
        );
      }
    } catch (error) {
      warnings.push(`Could not determine file size: ${error}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Prepare output path and ensure directory exists
   */
  static async prepareOutputPath(
    inputPath: string,
    outputPath?: string
  ): Promise<string> {
    const finalOutputPath = await this.generateOutputPath(
      inputPath,
      outputPath
    );
    const outputDir = dirname(finalOutputPath);

    await this.ensureDirectory(outputDir);

    return finalOutputPath;
  }
}
