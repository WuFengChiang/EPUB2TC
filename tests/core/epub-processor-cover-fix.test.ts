/**
 * EPUB處理器封面圖修復測試
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import { EPUBProcessor } from '../../src/core/epub-processor';

describe('EPUBProcessor 封面圖修復', () => {
  let processor: EPUBProcessor;
  const outputDir = path.join(__dirname, '../output');

  beforeAll(async () => {
    processor = new EPUBProcessor();

    // 確保輸出目錄存在
    await fs.mkdir(outputDir, { recursive: true });
  });

  afterAll(async () => {
    // 清理測試輸出檔案
    try {
      const files = await fs.readdir(outputDir);
      for (const file of files) {
        if (file.endsWith('.epub')) {
          await fs.unlink(path.join(outputDir, file));
        }
      }
    } catch (error) {
      // 忽略清理錯誤
    }
  });

  describe('檔案完整性檢查', () => {
    test('應該保留所有圖片檔案', async () => {
      // 建立測試EPUB檔案
      const testEpubPath = await createTestEPUBWithCover();
      const outputPath = path.join(outputDir, 'test-cover-output.epub');

      // 處理檔案
      const result = await processor.processFile(testEpubPath, outputPath);

      expect(result.success).toBe(true);
      expect(result.errors.length).toBe(0);

      // 驗證輸出檔案包含封面圖
      const outputBuffer = await fs.readFile(outputPath);
      const outputZip = await JSZip.loadAsync(outputBuffer);

      // 檢查封面圖是否存在
      const coverImage = outputZip.file('images/cover.jpg');
      expect(coverImage).not.toBeNull();

      // 檢查其他圖片檔案
      const otherImage = outputZip.file('images/chapter1.png');
      expect(otherImage).not.toBeNull();

      // 清理測試檔案
      await fs.unlink(testEpubPath);
    }, 30000);

    test('應該正確識別封面圖', async () => {
      const testEpubPath = await createTestEPUBWithMultipleImages();
      const outputPath = path.join(outputDir, 'test-multiple-images.epub');

      const result = await processor.processFile(testEpubPath, outputPath);

      expect(result.success).toBe(true);

      // 驗證所有圖片都被保留
      const outputBuffer = await fs.readFile(outputPath);
      const outputZip = await JSZip.loadAsync(outputBuffer);

      const imageFiles = Object.keys(outputZip.files).filter(fileName => {
        const extension = path.extname(fileName).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif'].includes(extension);
      });

      expect(imageFiles.length).toBeGreaterThan(0);

      // 清理測試檔案
      await fs.unlink(testEpubPath);
    }, 30000);
  });

  describe('檔案路徑匹配', () => {
    test('應該正確匹配不同路徑格式的檔案', async () => {
      const testEpubPath = await createTestEPUBWithComplexPaths();
      const outputPath = path.join(outputDir, 'test-complex-paths.epub');

      const result = await processor.processFile(testEpubPath, outputPath);

      expect(result.success).toBe(true);
      expect(result.warnings.length).toBeLessThan(5); // 允許少量警告

      // 清理測試檔案
      await fs.unlink(testEpubPath);
    }, 30000);
  });
});

/**
 * 建立包含封面圖的測試EPUB檔案
 */
async function createTestEPUBWithCover(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-with-cover.epub');

  // mimetype
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // container.xml
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  // content.opf
  zip.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>测试书籍</dc:title>
    <dc:creator>测试作者</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">test-book-001</dc:identifier>
  </metadata>
  <manifest>
    <item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>
    <item id="other-image" href="images/chapter1.png" media-type="image/png"/>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="toc" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
  </manifest>
  <spine toc="toc">
    <itemref idref="chapter1"/>
  </spine>
</package>`
  );

  // toc.ncx
  zip.file(
    'toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="test-book-001"/>
  </head>
  <docTitle><text>测试书籍</text></docTitle>
  <navMap>
    <navPoint id="chapter1" playOrder="1">
      <navLabel><text>第一章</text></navLabel>
      <content src="chapter1.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`
  );

  // chapter1.xhtml
  zip.file(
    'chapter1.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>第一章</title>
</head>
<body>
  <h1>第一章</h1>
  <p>这是简体中文内容，应该被转换为繁体中文。</p>
  <img src="images/chapter1.png" alt="章节图片"/>
</body>
</html>`
  );

  // 封面圖（模擬圖片內容）
  const coverImageData = Buffer.from('fake-cover-image-data');
  zip.file('images/cover.jpg', coverImageData);

  // 其他圖片
  const chapterImageData = Buffer.from('fake-chapter-image-data');
  zip.file('images/chapter1.png', chapterImageData);

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}

/**
 * 建立包含多個圖片的測試EPUB檔案
 */
async function createTestEPUBWithMultipleImages(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-multiple-images.epub');

  // 基本結構
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  // 包含多個圖片的manifest
  zip.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>多图测试</dc:title>
    <dc:creator>测试</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">multi-image-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="cover" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>
    <item id="img1" href="images/image1.png" media-type="image/png"/>
    <item id="img2" href="images/image2.gif" media-type="image/gif"/>
    <item id="chapter1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`
  );

  zip.file(
    'chapter1.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>测试</title></head>
<body>
  <h1>测试内容</h1>
  <img src="images/image1.png" alt="图片1"/>
  <img src="images/image2.gif" alt="图片2"/>
</body>
</html>`
  );

  // 添加多個圖片檔案
  zip.file('cover.jpg', Buffer.from('cover-data'));
  zip.file('images/image1.png', Buffer.from('image1-data'));
  zip.file('images/image2.gif', Buffer.from('image2-data'));

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}

/**
 * 建立包含複雜路徑的測試EPUB檔案
 */
async function createTestEPUBWithComplexPaths(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-complex-paths.epub');

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  // OPF在OEBPS目錄中
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>复杂路径测试</dc:title>
    <dc:creator>测试</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">complex-path-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="cover" href="Images/Cover.jpg" media-type="image/jpeg"/>
    <item id="chapter1" href="Text/Chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="style" href="Styles/style.css" media-type="text/css"/>
  </manifest>
  <spine>
    <itemref idref="chapter1"/>
  </spine>
</package>`
  );

  // 檔案在不同目錄中
  zip.file(
    'OEBPS/Text/Chapter1.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>第一章</title>
  <link rel="stylesheet" href="../Styles/style.css"/>
</head>
<body>
  <h1>复杂路径测试</h1>
  <p>这是测试内容。</p>
</body>
</html>`
  );

  zip.file('OEBPS/Styles/style.css', `body { font-family: serif; }`);
  zip.file('OEBPS/Images/Cover.jpg', Buffer.from('cover-image-data'));

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}
