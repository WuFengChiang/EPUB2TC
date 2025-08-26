/**
 * EPUB驗證器測試
 */

import {
  EPUBValidator,
  ValidationResult,
  createEmptyValidationResult,
  validateValidationResult,
} from '../../src/core/validator';
import { EPUBContent, EPUBMetadata } from '../../src/models/epub';
import JSZip from 'jszip';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';

describe('EPUBValidator', () => {
  let validator: EPUBValidator;
  const testDir = join(__dirname, 'test-files');
  const testEpubPath = join(testDir, 'test.epub');

  beforeAll(async () => {
    // 建立測試目錄
    try {
      await mkdir(testDir, { recursive: true });
    } catch (error) {
      // 目錄可能已存在
    }
  });

  beforeEach(() => {
    validator = new EPUBValidator();
  });

  afterEach(async () => {
    // 清理測試檔案
    try {
      await unlink(testEpubPath);
    } catch (error) {
      // 檔案可能不存在
    }
  });

  describe('validateFile', () => {
    it('應該驗證有效的EPUB檔案', async () => {
      // 建立有效的EPUB檔案
      const zip = new JSZip();

      // 添加mimetype檔案
      zip.file('mimetype', 'application/epub+zip');

      // 添加container.xml
      const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
      zip.file('META-INF/container.xml', containerXml);

      // 添加OPF檔案
      const opfContent = `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>測試書籍</dc:title>
    <dc:creator>測試作者</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier>test-book-001</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`;
      zip.file('OEBPS/content.opf', opfContent);

      // 添加章節檔案
      zip.file(
        'OEBPS/chapter1.xhtml',
        '<html><body><h1>第一章</h1></body></html>'
      );

      // 生成EPUB檔案
      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.fileSize).toBeGreaterThan(0);
      expect(result.hasEncryptedContent).toBe(false);
      expect(result.epubVersion).toBe('3.0');
      expect(result.filePath).toBe(testEpubPath);
    });

    it('應該檢測缺少mimetype檔案的錯誤', async () => {
      const zip = new JSZip();

      // 只添加container.xml，不添加mimetype
      const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
      zip.file('META-INF/container.xml', containerXml);

      // 添加OPF檔案以避免額外的錯誤
      const opfContent = `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>測試</dc:title>
    <dc:creator>作者</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier>test</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`;
      zip.file('OEBPS/content.opf', opfContent);

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e => e.message.includes('缺少必要的mimetype檔案'))
      ).toBe(true);
    });

    it('應該檢測錯誤的mimetype內容', async () => {
      const zip = new JSZip();

      // 添加錯誤的mimetype內容
      zip.file('mimetype', 'application/zip');

      const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
      zip.file('META-INF/container.xml', containerXml);

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e => e.message.includes('mimetype檔案內容不正確'))
      ).toBe(true);
    });

    it('應該檢測缺少container.xml檔案的錯誤', async () => {
      const zip = new JSZip();
      zip.file('mimetype', 'application/epub+zip');

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e =>
          e.message.includes('缺少必要的META-INF/container.xml檔案')
        )
      ).toBe(true);
    });

    it('應該檢測大檔案警告', async () => {
      const zip = new JSZip();
      zip.file('mimetype', 'application/epub+zip');

      // 建立大檔案內容（模擬超過100MB）
      const largeContent = 'x'.repeat(1024 * 1024); // 1MB
      for (let i = 0; i < 101; i++) {
        zip.file(`large-file-${i}.txt`, largeContent);
      }

      const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
      zip.file('META-INF/container.xml', containerXml);

      const opfContent = `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>大檔案測試</dc:title>
    <dc:creator>測試作者</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier>large-file-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`;
      zip.file('OEBPS/content.opf', opfContent);
      zip.file(
        'OEBPS/chapter1.xhtml',
        '<html><body><h1>測試</h1></body></html>'
      );

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.warnings.some(w => w.includes('超過建議大小 100MB'))).toBe(
        true
      );
      expect(result.fileSize).toBeGreaterThan(100 * 1024 * 1024);
    });

    it('應該檢測加密內容', async () => {
      const zip = new JSZip();
      zip.file('mimetype', 'application/epub+zip');

      // 添加encryption.xml檔案
      const encryptionXml = `<?xml version="1.0" encoding="UTF-8"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <EncryptedData>
    <EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
  </EncryptedData>
</encryption>`;
      zip.file('META-INF/encryption.xml', encryptionXml);

      const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
      zip.file('META-INF/container.xml', containerXml);

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      await writeFile(testEpubPath, buffer);

      const result = await validator.validateFile(testEpubPath);

      expect(result.hasEncryptedContent).toBe(true);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.message.includes('包含加密內容'))).toBe(
        true
      );
    });

    it('應該處理不存在的檔案', async () => {
      const nonExistentPath = join(testDir, 'non-existent.epub');

      const result = await validator.validateFile(nonExistentPath);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('無法讀取或解析EPUB檔案');
    });

    it('應該處理損壞的ZIP檔案', async () => {
      // 建立無效的ZIP檔案
      await writeFile(testEpubPath, Buffer.from('這不是一個有效的ZIP檔案'));

      const result = await validator.validateFile(testEpubPath);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]?.message).toContain('無法讀取或解析EPUB檔案');
    });
  });

  describe('validateStructure', () => {
    it('應該驗證有效的EPUB內容結構', async () => {
      const validContent: EPUBContent = {
        files: new Map([
          ['OEBPS/content.opf', Buffer.from('opf content')],
          ['OEBPS/chapter1.xhtml', Buffer.from('chapter content')],
        ]),
        metadata: {
          title: '測試書籍',
          author: '測試作者',
          language: 'zh-CN',
          identifier: 'test-001',
        },
        manifest: [
          {
            id: 'chapter1',
            href: 'OEBPS/chapter1.xhtml',
            mediaType: 'application/xhtml+xml',
          },
        ],
        spine: [
          {
            idref: 'chapter1',
          },
        ],
        toc: [],
      };

      const result = await validator.validateStructure(validContent);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.fileSize).toBeGreaterThan(0);
    });

    it('應該檢測無效的元數據', async () => {
      const invalidContent: EPUBContent = {
        files: new Map(),
        metadata: {
          title: '', // 空標題
          author: '測試作者',
          language: 'zh-CN',
          identifier: 'test-001',
        },
        manifest: [],
        spine: [],
        toc: [],
      };

      const result = await validator.validateStructure(invalidContent);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e => e.message.includes('元數據格式無效'))
      ).toBe(true);
    });

    it('應該檢測空的manifest', async () => {
      const invalidContent: EPUBContent = {
        files: new Map(),
        metadata: {
          title: '測試書籍',
          author: '測試作者',
          language: 'zh-CN',
          identifier: 'test-001',
        },
        manifest: [], // 空manifest
        spine: [],
        toc: [],
      };

      const result = await validator.validateStructure(invalidContent);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e => e.message.includes('manifest不能為空'))
      ).toBe(true);
    });

    it('應該檢測spine引用不存在的manifest項目', async () => {
      const invalidContent: EPUBContent = {
        files: new Map(),
        metadata: {
          title: '測試書籍',
          author: '測試作者',
          language: 'zh-CN',
          identifier: 'test-001',
        },
        manifest: [
          {
            id: 'chapter1',
            href: 'chapter1.xhtml',
            mediaType: 'application/xhtml+xml',
          },
        ],
        spine: [
          {
            idref: 'chapter2', // 不存在的引用
          },
        ],
        toc: [],
      };

      const result = await validator.validateStructure(invalidContent);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e =>
          e.message.includes('spine項目 "chapter2" 在manifest中不存在')
        )
      ).toBe(true);
    });

    it('應該檢測manifest引用不存在的檔案', async () => {
      const invalidContent: EPUBContent = {
        files: new Map([['chapter1.xhtml', Buffer.from('content')]]),
        metadata: {
          title: '測試書籍',
          author: '測試作者',
          language: 'zh-CN',
          identifier: 'test-001',
        },
        manifest: [
          {
            id: 'chapter1',
            href: 'chapter1.xhtml',
            mediaType: 'application/xhtml+xml',
          },
          {
            id: 'chapter2',
            href: 'chapter2.xhtml', // 檔案不存在
            mediaType: 'application/xhtml+xml',
          },
        ],
        spine: [
          {
            idref: 'chapter1',
          },
        ],
        toc: [],
      };

      const result = await validator.validateStructure(invalidContent);

      expect(result.isValid).toBe(false);
      expect(
        result.errors.some(e =>
          e.message.includes('manifest中的檔案 "chapter2.xhtml" 不存在')
        )
      ).toBe(true);
    });
  });

  describe('validateMetadata', () => {
    it('應該驗證有效的元數據', () => {
      const validMetadata: EPUBMetadata = {
        title: '測試書籍',
        author: '測試作者',
        language: 'zh-CN',
        identifier: 'test-001',
        publisher: '測試出版社',
        description: '這是一本測試書籍',
      };

      const result = validator.validateMetadata(validMetadata);

      expect(result).toBe(true);
    });

    it('應該拒絕缺少必要字段的元數據', () => {
      const invalidMetadata = {
        title: '測試書籍',
        author: '測試作者',
        // 缺少language和identifier
      } as EPUBMetadata;

      const result = validator.validateMetadata(invalidMetadata);

      expect(result).toBe(false);
    });

    it('應該拒絕空字符串字段', () => {
      const invalidMetadata: EPUBMetadata = {
        title: '', // 空字符串
        author: '測試作者',
        language: 'zh-CN',
        identifier: 'test-001',
      };

      const result = validator.validateMetadata(invalidMetadata);

      expect(result).toBe(false);
    });

    it('應該驗證語言代碼格式', () => {
      const validLanguages = ['zh', 'zh-CN', 'zh-TW', 'en', 'en-US'];
      const invalidLanguages = ['chinese', 'zh_CN', 'zh-cn', '123', ''];

      for (const lang of validLanguages) {
        const metadata: EPUBMetadata = {
          title: '測試',
          author: '作者',
          language: lang,
          identifier: 'test',
        };
        expect(validator.validateMetadata(metadata)).toBe(true);
      }

      for (const lang of invalidLanguages) {
        const metadata: EPUBMetadata = {
          title: '測試',
          author: '作者',
          language: lang,
          identifier: 'test',
        };
        expect(validator.validateMetadata(metadata)).toBe(false);
      }
    });

    it('應該處理null或undefined元數據', () => {
      expect(validator.validateMetadata(null as any)).toBe(false);
      expect(validator.validateMetadata(undefined as any)).toBe(false);
      expect(validator.validateMetadata({} as any)).toBe(false);
    });
  });

  describe('工具函數', () => {
    it('createEmptyValidationResult應該建立空的驗證結果', () => {
      const filePath = '/test/path.epub';
      const result = createEmptyValidationResult(filePath);

      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(result.fileSize).toBe(0);
      expect(result.hasEncryptedContent).toBe(false);
      expect(result.filePath).toBe(filePath);
    });

    it('validateValidationResult應該驗證ValidationResult格式', () => {
      const validResult: ValidationResult = {
        isValid: true,
        errors: [],
        warnings: [],
        fileSize: 1024,
        hasEncryptedContent: false,
        filePath: '/test/path.epub',
      };

      expect(validateValidationResult(validResult)).toBe(true);

      // 測試無效格式
      expect(validateValidationResult(null)).toBe(false);
      expect(validateValidationResult({})).toBe(false);
      expect(validateValidationResult({ isValid: 'true' })).toBe(false);
      expect(
        validateValidationResult({
          isValid: true,
          errors: 'not array',
        })
      ).toBe(false);
    });
  });
});
