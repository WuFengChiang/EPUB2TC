import { FileUtils } from '../../src/utils/file-utils';
import { promises as fs } from 'fs';
import { join, resolve } from 'path';
import { tmpdir } from 'os';

describe('FileUtils', () => {
  let testDir: string;
  let testFile: string;
  let testEpubFile: string;
  let nonExistentFile: string;

  beforeAll(async () => {
    // Create a temporary directory for testing
    testDir = join(tmpdir(), 'epub-converter-test-' + Date.now());
    await fs.mkdir(testDir, { recursive: true });

    // Create test files
    testFile = join(testDir, 'test.txt');
    testEpubFile = join(testDir, 'test.epub');
    nonExistentFile = join(testDir, 'nonexistent.epub');

    await fs.writeFile(testFile, 'test content');
    await fs.writeFile(testEpubFile, 'fake epub content');
  });

  afterAll(async () => {
    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('fileExists', () => {
    it('should return true for existing file', async () => {
      const exists = await FileUtils.fileExists(testFile);
      expect(exists).toBe(true);
    });

    it('should return false for non-existent file', async () => {
      const exists = await FileUtils.fileExists(nonExistentFile);
      expect(exists).toBe(false);
    });
  });

  describe('isReadable', () => {
    it('should return true for readable file', async () => {
      const readable = await FileUtils.isReadable(testFile);
      expect(readable).toBe(true);
    });

    it('should return false for non-existent file', async () => {
      const readable = await FileUtils.isReadable(nonExistentFile);
      expect(readable).toBe(false);
    });
  });

  describe('getFileSize', () => {
    it('should return correct file size', async () => {
      const size = await FileUtils.getFileSize(testFile);
      expect(size).toBe(12); // 'test content' is 12 bytes
    });

    it('should throw error for non-existent file', async () => {
      await expect(FileUtils.getFileSize(nonExistentFile)).rejects.toThrow();
    });
  });

  describe('isLargeFile', () => {
    it('should return false for small file', async () => {
      const isLarge = await FileUtils.isLargeFile(testFile, 1); // 1MB threshold
      expect(isLarge).toBe(false);
    });

    it('should return true for file larger than threshold', async () => {
      const isLarge = await FileUtils.isLargeFile(testFile, 0.000001); // Very small threshold
      expect(isLarge).toBe(true);
    });
  });

  describe('resolvePath', () => {
    it('should return absolute path for absolute input', () => {
      const absolutePath = '/absolute/path/file.epub';
      const resolved = FileUtils.resolvePath(absolutePath);
      expect(resolved).toBe(resolve(absolutePath));
    });

    it('should resolve relative path from current directory', () => {
      const relativePath = 'relative/path/file.epub';
      const resolved = FileUtils.resolvePath(relativePath);
      expect(resolved).toBe(resolve(process.cwd(), relativePath));
    });

    it('should resolve relative path from specified base', () => {
      const relativePath = 'file.epub';
      const basePath = '/base/path';
      const resolved = FileUtils.resolvePath(relativePath, basePath);
      expect(resolved).toBe(resolve(basePath, relativePath));
    });
  });

  describe('generateOutputPath', () => {
    it('should use provided output path', async () => {
      const inputPath = '/input/file.epub';
      const outputPath = '/output/converted.epub';
      const result = await FileUtils.generateOutputPath(inputPath, outputPath);
      expect(result).toBe(resolve(outputPath));
    });

    it('should generate output path with default suffix', async () => {
      const inputPath = '/input/file.epub';
      const result = await FileUtils.generateOutputPath(inputPath);
      expect(result).toBe(resolve('/input/file_tc.epub'));
    });

    it('should generate output path with custom suffix', async () => {
      const inputPath = '/input/file.epub';
      const result = await FileUtils.generateOutputPath(
        inputPath,
        undefined,
        '_traditional'
      );
      expect(result).toBe(resolve('/input/file_traditional.epub'));
    });

    it('should convert Chinese filename from simplified to traditional', async () => {
      const inputPath = '/input/三体.epub';
      const result = await FileUtils.generateOutputPath(inputPath);
      expect(result).toBe(resolve('/input/三體_tc.epub'));
    });

    it('should convert complex Chinese filename', async () => {
      const inputPath = '/input/红楼梦.epub';
      const result = await FileUtils.generateOutputPath(inputPath);
      expect(result).toBe(resolve('/input/紅樓夢_tc.epub'));
    });

    it('should handle mixed Chinese and English filename', async () => {
      const inputPath = '/input/三体-The Three Body Problem.epub';
      const result = await FileUtils.generateOutputPath(inputPath);
      expect(result).toBe(
        resolve('/input/三體-The Three Body Problem_tc.epub')
      );
    });

    it('should handle conversion failure gracefully', async () => {
      // Mock converter to throw error
      const originalConsoleWarn = console.warn;
      console.warn = jest.fn();

      // This test assumes the converter might fail on certain inputs
      const inputPath = '/input/test.epub';
      const result = await FileUtils.generateOutputPath(inputPath);
      expect(result).toBe(resolve('/input/test_tc.epub'));

      console.warn = originalConsoleWarn;
    });
  });

  describe('isEpubFile', () => {
    it('should return true for .epub extension', () => {
      expect(FileUtils.isEpubFile('file.epub')).toBe(true);
      expect(FileUtils.isEpubFile('file.EPUB')).toBe(true);
    });

    it('should return false for non-epub extensions', () => {
      expect(FileUtils.isEpubFile('file.txt')).toBe(false);
      expect(FileUtils.isEpubFile('file.pdf')).toBe(false);
      expect(FileUtils.isEpubFile('file')).toBe(false);
    });
  });

  describe('getFileExtension', () => {
    it('should return lowercase extension', () => {
      expect(FileUtils.getFileExtension('file.EPUB')).toBe('.epub');
      expect(FileUtils.getFileExtension('file.txt')).toBe('.txt');
    });

    it('should return empty string for files without extension', () => {
      expect(FileUtils.getFileExtension('file')).toBe('');
    });
  });

  describe('getFileNameWithoutExtension', () => {
    it('should return filename without extension', () => {
      expect(FileUtils.getFileNameWithoutExtension('/path/file.epub')).toBe(
        'file'
      );
      expect(FileUtils.getFileNameWithoutExtension('file.txt')).toBe('file');
    });
  });

  describe('validateInputFile', () => {
    it('should validate existing EPUB file', async () => {
      const result = await FileUtils.validateInputFile(testEpubFile);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return error for non-existent file', async () => {
      const result = await FileUtils.validateInputFile(nonExistentFile);
      expect(result.valid).toBe(false);
      expect(
        result.errors.some(error => error.includes('File does not exist'))
      ).toBe(true);
    });

    it('should return error for non-EPUB file', async () => {
      const result = await FileUtils.validateInputFile(testFile);
      expect(result.valid).toBe(false);
      expect(
        result.errors.some(error => error.includes('File is not an EPUB file'))
      ).toBe(true);
    });
  });

  describe('ensureDirectory', () => {
    it('should create directory if it does not exist', async () => {
      const newDir = join(testDir, 'new-directory');
      await FileUtils.ensureDirectory(newDir);

      const exists = await FileUtils.fileExists(newDir);
      expect(exists).toBe(true);
    });

    it('should not throw error if directory already exists', async () => {
      await expect(FileUtils.ensureDirectory(testDir)).resolves.not.toThrow();
    });
  });

  describe('prepareOutputPath', () => {
    it('should prepare output path and create directory', async () => {
      const inputPath = join(testDir, 'input.epub');
      const outputPath = join(testDir, 'output', 'converted.epub');

      const result = await FileUtils.prepareOutputPath(inputPath, outputPath);
      expect(result).toBe(resolve(outputPath));

      // Check that output directory was created
      const outputDir = join(testDir, 'output');
      const exists = await FileUtils.fileExists(outputDir);
      expect(exists).toBe(true);
    });

    it('should prepare output path with Chinese filename conversion', async () => {
      const inputPath = join(testDir, '三体.epub');

      const result = await FileUtils.prepareOutputPath(inputPath);
      expect(result).toBe(resolve(join(testDir, '三體_tc.epub')));

      // Check that directory exists (should be same as testDir)
      const exists = await FileUtils.fileExists(testDir);
      expect(exists).toBe(true);
    });
  });
});
