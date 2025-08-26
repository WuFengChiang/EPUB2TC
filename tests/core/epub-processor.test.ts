/**
 * EPUB處理器整合測試
 * 測試完整的EPUB轉換流程
 */

import { EPUBProcessor } from '../../src/core/epub-processor';
import { ConversionResult } from '../../src/models/conversion';
import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';

describe('EPUBProcessor', () => {
  let processor: EPUBProcessor;
  const testDataDir = path.join(__dirname, 'test-files');
  const tempDir = path.join(__dirname, 'temp');

  beforeAll(async () => {
    processor = new EPUBProcessor();

    // 創建測試目錄
    await fs.mkdir(testDataDir, { recursive: true });
    await fs.mkdir(tempDir, { recursive: true });
  });

  afterAll(async () => {
    // 清理測試檔案
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      console.warn('清理測試檔案失敗:', error);
    }
  });

  beforeEach(() => {
    // 重置處理器狀態
    processor = new EPUBProcessor();
  });

  describe('processFile', () => {
    it('應該成功處理有效的EPUB檔案', async () => {
      // 創建測試EPUB檔案
      const testEpubPath = path.join(tempDir, 'test-input.epub');
      const outputPath = path.join(tempDir, 'test-output.epub');

      await createTestEPUB(testEpubPath);

      // 處理檔案
      const result = await processor.processFile(testEpubPath, outputPath);

      // 驗證結果
      expect(result.success).toBe(true);
      expect(result.inputPath).toBe(testEpubPath);
      expect(result.outputPath).toBe(outputPath);
      expect(result.errors).toHaveLength(0);
      expect(result.stats.processingTime).toBeGreaterThan(0);
      expect(result.stats.totalCharacters).toBeGreaterThan(0);

      // 驗證輸出檔案存在
      const outputExists = await fs
        .access(outputPath)
        .then(() => true)
        .catch(() => false);
      expect(outputExists).toBe(true);

      // 驗證輸出檔案是有效的EPUB
      const outputBuffer = await fs.readFile(outputPath);
      const outputZip = await JSZip.loadAsync(outputBuffer);

      expect(outputZip.file('mimetype')).toBeTruthy();
      expect(outputZip.file('META-INF/container.xml')).toBeTruthy();
    }, 30000);

    it('應該處理不存在的檔案並返回錯誤', async () => {
      const nonExistentPath = path.join(tempDir, 'non-existent.epub');
      const outputPath = path.join(tempDir, 'output.epub');

      const result = await processor.processFile(nonExistentPath, outputPath);

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]?.type).toBe('IO');
      expect(result.errors[0]?.message).toContain('輸入檔案不存在');
    });

    it('應該處理無效的EPUB檔案', async () => {
      // 創建無效的EPUB檔案（空檔案）
      const invalidEpubPath = path.join(tempDir, 'invalid.epub');
      const outputPath = path.join(tempDir, 'output.epub');

      await fs.writeFile(invalidEpubPath, '');

      const result = await processor.processFile(invalidEpubPath, outputPath);

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('應該正確轉換簡體中文內容', async () => {
      // 創建包含簡體中文的測試EPUB
      const testEpubPath = path.join(tempDir, 'chinese-test.epub');
      const outputPath = path.join(tempDir, 'chinese-output.epub');

      await createChineseTestEPUB(testEpubPath);

      const result = await processor.processFile(testEpubPath, outputPath);

      expect(result.success).toBe(true);
      expect(result.stats.convertedCharacters).toBeGreaterThan(0);
      expect(result.stats.conversionRate).toBeGreaterThan(0);

      // 驗證輸出檔案包含繁體中文
      const outputBuffer = await fs.readFile(outputPath);
      const outputZip = await JSZip.loadAsync(outputBuffer);

      // 檢查HTML內容是否已轉換
      const htmlFile = outputZip.file('chapter1.html');
      if (htmlFile) {
        const htmlContent = await htmlFile.async('text');
        expect(htmlContent).toContain('繁體'); // 簡體的"繁体"應該轉換為"繁體"
        expect(htmlContent).toContain('測試'); // 簡體的"测试"應該轉換為"測試"
      }
    }, 30000);

    it('應該更新元數據語言標籤', async () => {
      const testEpubPath = path.join(tempDir, 'metadata-test.epub');
      const outputPath = path.join(tempDir, 'metadata-output.epub');

      await createTestEPUB(testEpubPath, 'zh-CN'); // 創建簡體中文EPUB

      const result = await processor.processFile(testEpubPath, outputPath);

      expect(result.success).toBe(true);

      // 驗證OPF檔案中的語言標籤已更新
      const outputBuffer = await fs.readFile(outputPath);
      const outputZip = await JSZip.loadAsync(outputBuffer);

      const opfFile = outputZip.file('content.opf');
      if (opfFile) {
        const opfContent = await opfFile.async('text');
        expect(opfContent).toContain('zh-TW');
        expect(opfContent).not.toContain('zh-CN');
      }
    }, 30000);
  });

  describe('getProcessingSummary', () => {
    it('應該生成正確的處理摘要', () => {
      const mockResult: ConversionResult = {
        success: true,
        inputPath: '/test/input.epub',
        outputPath: '/test/output.epub',
        stats: {
          totalCharacters: 1000,
          convertedCharacters: 500,
          conversionRate: 0.5,
          processingTime: 2000,
          filesProcessed: 10,
          htmlFilesProcessed: 5,
          filesSkipped: 0,
        },
        errors: [],
        warnings: ['測試警告'],
        startTime: new Date(),
        endTime: new Date(),
      };

      const summary = processor.getProcessingSummary(mockResult);

      expect(summary).toContain('轉換完成！');
      expect(summary).toContain('/test/output.epub');
      expect(summary).toContain('2000ms');
      expect(summary).toContain('500/1000');
      expect(summary).toContain('50.0%');
      expect(summary).toContain('500 字符/秒');
      expect(summary).toContain('5/10');
      expect(summary).toContain('⚠️  警告: 1 個');
    });
  });
});

/**
 * 創建測試用的EPUB檔案
 */
async function createTestEPUB(
  filePath: string,
  language: string = 'zh-CN'
): Promise<void> {
  const zip = new JSZip();

  // mimetype
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // META-INF/container.xml
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  zip.file('META-INF/container.xml', containerXml);

  // content.opf
  const opfContent = `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>测试书籍</dc:title>
    <dc:creator>测试作者</dc:creator>
    <dc:language>${language}</dc:language>
    <dc:identifier id="bookid">test-book-001</dc:identifier>
    <dc:publisher>测试出版社</dc:publisher>
    <dc:description>这是一个测试用的电子书</dc:description>
  </metadata>
  <manifest>
    <item id="chapter1" href="chapter1.html" media-type="application/xhtml+xml"/>
    <item id="style" href="style.css" media-type="text/css"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="chapter1"/>
  </spine>
</package>`;
  zip.file('content.opf', opfContent);

  // chapter1.html
  const htmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>第一章</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
  <h1>第一章：测试章节</h1>
  <p>这是一个测试段落，包含简体中文内容。</p>
  <p>我们将测试繁体转换功能。</p>
</body>
</html>`;
  zip.file('chapter1.html', htmlContent);

  // style.css
  const cssContent = `/* 测试样式表 */
body {
  font-family: "宋体", serif;
  line-height: 1.6;
}

h1 {
  color: #333;
  /* 标题样式 */
}`;
  zip.file('style.css', cssContent);

  // toc.ncx
  const ncxContent = `<?xml version="1.0" encoding="UTF-8"?>
<ncx version="2005-1" xmlns="http://www.daisy.org/z3986/2005/ncx/">
  <head>
    <meta name="dtb:uid" content="test-book-001"/>
  </head>
  <docTitle>
    <text>测试书籍</text>
  </docTitle>
  <navMap>
    <navPoint id="chapter1" playOrder="1">
      <navLabel>
        <text>第一章：测试章节</text>
      </navLabel>
      <content src="chapter1.html"/>
    </navPoint>
  </navMap>
</ncx>`;
  zip.file('toc.ncx', ncxContent);

  // 生成EPUB檔案
  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  await fs.writeFile(filePath, zipBuffer);
}

/**
 * 創建包含更多簡體中文內容的測試EPUB
 */
async function createChineseTestEPUB(filePath: string): Promise<void> {
  const zip = new JSZip();

  // mimetype
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // META-INF/container.xml
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  zip.file('META-INF/container.xml', containerXml);

  // content.opf
  const opfContent = `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>简繁转换测试</dc:title>
    <dc:creator>测试作者</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="bookid">chinese-test-001</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter1" href="chapter1.html" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`;
  zip.file('content.opf', opfContent);

  // chapter1.html - 包含大量簡體中文
  const htmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>简繁转换测试</title>
</head>
<body>
  <h1>简繁转换测试</h1>
  <p>这个测试包含了许多简体中文字符，用来验证转换功能。</p>
  <p>常见的简体字：国家、学习、会议、说话、这样、那样、来源、对于、时间、问题。</p>
  <p>繁体字应该是：國家、學習、會議、說話、這樣、那樣、來源、對於、時間、問題。</p>
  <p>标点符号测试："引号"、'单引号'。</p>
</body>
</html>`;
  zip.file('chapter1.html', htmlContent);

  // 生成EPUB檔案
  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  await fs.writeFile(filePath, zipBuffer);
}
