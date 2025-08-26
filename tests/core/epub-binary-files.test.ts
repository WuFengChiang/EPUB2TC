/**
 * EPUB二進位檔案處理測試
 * 確保圖片等二進位檔案不會被損壞
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import JSZip from 'jszip';
import { EPUBProcessor } from '../../src/core/epub-processor';

describe('EPUB二進位檔案處理', () => {
  let processor: EPUBProcessor;
  const outputDir = path.join(__dirname, '../output');

  beforeAll(async () => {
    processor = new EPUBProcessor();
    await fs.mkdir(outputDir, { recursive: true });
  });

  afterAll(async () => {
    // 清理測試輸出檔案
    try {
      const files = await fs.readdir(outputDir);
      for (const file of files) {
        if (file.startsWith('binary-test-') && file.endsWith('.epub')) {
          await fs.unlink(path.join(outputDir, file));
        }
      }
    } catch (error) {
      // 忽略清理錯誤
    }
  });

  test('應該正確保留JPEG圖片檔案', async () => {
    // 建立包含JPEG圖片的測試EPUB
    const testEpubPath = await createTestEPUBWithJPEG();
    const outputPath = path.join(outputDir, 'binary-test-jpeg.epub');

    // 處理檔案
    const result = await processor.processFile(testEpubPath, outputPath);

    expect(result.success).toBe(true);
    expect(result.errors.length).toBe(0);

    // 驗證JPEG檔案完整性
    await verifyJPEGIntegrity(testEpubPath, outputPath, 'test-image.jpg');

    // 清理
    await fs.unlink(testEpubPath);
  }, 30000);

  test('應該正確保留PNG圖片檔案', async () => {
    const testEpubPath = await createTestEPUBWithPNG();
    const outputPath = path.join(outputDir, 'binary-test-png.epub');

    const result = await processor.processFile(testEpubPath, outputPath);

    expect(result.success).toBe(true);
    expect(result.errors.length).toBe(0);

    // 驗證PNG檔案完整性
    await verifyBinaryFileIntegrity(testEpubPath, outputPath, 'test-image.png');

    // 清理
    await fs.unlink(testEpubPath);
  }, 30000);

  test('應該正確處理多種二進位檔案類型', async () => {
    const testEpubPath = await createTestEPUBWithMultipleBinaryFiles();
    const outputPath = path.join(outputDir, 'binary-test-multiple.epub');

    const result = await processor.processFile(testEpubPath, outputPath);

    expect(result.success).toBe(true);
    expect(result.errors.length).toBe(0);

    // 驗證多個檔案
    await verifyBinaryFileIntegrity(testEpubPath, outputPath, 'image.jpg');
    await verifyBinaryFileIntegrity(testEpubPath, outputPath, 'icon.png');
    await verifyBinaryFileIntegrity(testEpubPath, outputPath, 'diagram.gif');

    // 清理
    await fs.unlink(testEpubPath);
  }, 30000);
});

/**
 * 建立包含JPEG圖片的測試EPUB
 */
async function createTestEPUBWithJPEG(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-with-jpeg.epub');

  // 基本EPUB結構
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

  zip.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>二進位檔案測試</dc:title>
    <dc:creator>測試</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">binary-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="image" href="test-image.jpg" media-type="image/jpeg"/>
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
<head><title>測試章節</title></head>
<body>
  <h1>這是簡體中文標題</h1>
  <p>這段文字應該被轉換為繁體中文。</p>
  <img src="test-image.jpg" alt="測試圖片"/>
</body>
</html>`
  );

  // 建立一個真實的JPEG檔案（最小的有效JPEG）
  const jpegData = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43,
    0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
    0x09, 0x08, 0x0a, 0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b, 0x0c, 0x19, 0x12,
    0x13, 0x0f, 0x14, 0x1d, 0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20,
    0x24, 0x2e, 0x27, 0x20, 0x22, 0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29,
    0x2c, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1f, 0x27, 0x39, 0x3d, 0x38, 0x32,
    0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x01,
    0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xc4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xff, 0xc4,
    0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff, 0xda, 0x00, 0x0c,
    0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3f, 0x00, 0x00, 0xff,
    0xd9,
  ]);

  zip.file('test-image.jpg', jpegData);

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}

/**
 * 建立包含PNG圖片的測試EPUB
 */
async function createTestEPUBWithPNG(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-with-png.epub');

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

  zip.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>PNG測試</dc:title>
    <dc:creator>測試</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">png-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="image" href="test-image.png" media-type="image/png"/>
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
<head><title>PNG測試</title></head>
<body>
  <h1>PNG圖片測試</h1>
  <img src="test-image.png" alt="PNG圖片"/>
</body>
</html>`
  );

  // 建立一個最小的有效PNG檔案（1x1像素透明PNG）
  const pngData = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
    0x0b, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
    0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);

  zip.file('test-image.png', pngData);

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}

/**
 * 建立包含多種二進位檔案的測試EPUB
 */
async function createTestEPUBWithMultipleBinaryFiles(): Promise<string> {
  const zip = new JSZip();
  const testPath = path.join(__dirname, '../output/test-multiple-binary.epub');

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

  zip.file(
    'content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>多檔案測試</dc:title>
    <dc:creator>測試</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:identifier id="uid">multi-binary-test</dc:identifier>
  </metadata>
  <manifest>
    <item id="jpg" href="image.jpg" media-type="image/jpeg"/>
    <item id="png" href="icon.png" media-type="image/png"/>
    <item id="gif" href="diagram.gif" media-type="image/gif"/>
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
<head><title>多檔案測試</title></head>
<body>
  <h1>多種圖片格式測試</h1>
  <img src="image.jpg" alt="JPEG"/>
  <img src="icon.png" alt="PNG"/>
  <img src="diagram.gif" alt="GIF"/>
</body>
</html>`
  );

  // 添加不同格式的圖片檔案
  const jpegData = Buffer.from('fake-jpeg-data-for-testing');
  const pngData = Buffer.from('fake-png-data-for-testing');
  const gifData = Buffer.from('fake-gif-data-for-testing');

  zip.file('image.jpg', jpegData);
  zip.file('icon.png', pngData);
  zip.file('diagram.gif', gifData);

  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  await fs.writeFile(testPath, zipBuffer);

  return testPath;
}

/**
 * 驗證JPEG檔案完整性
 */
async function verifyJPEGIntegrity(
  originalPath: string,
  convertedPath: string,
  fileName: string
): Promise<void> {
  const originalZip = await JSZip.loadAsync(await fs.readFile(originalPath));
  const convertedZip = await JSZip.loadAsync(await fs.readFile(convertedPath));

  const originalFile = originalZip.file(fileName);
  const convertedFile = convertedZip.file(fileName);

  expect(originalFile).not.toBeNull();
  expect(convertedFile).not.toBeNull();

  const originalBuffer = await originalFile!.async('nodebuffer');
  const convertedBuffer = await convertedFile!.async('nodebuffer');

  // 檢查檔案大小
  expect(convertedBuffer.length).toBe(originalBuffer.length);

  // 檢查JPEG檔頭
  expect(convertedBuffer[0]).toBe(0xff);
  expect(convertedBuffer[1]).toBe(0xd8);

  // 檢查內容完全相同
  expect(Buffer.compare(originalBuffer, convertedBuffer)).toBe(0);
}

/**
 * 驗證二進位檔案完整性
 */
async function verifyBinaryFileIntegrity(
  originalPath: string,
  convertedPath: string,
  fileName: string
): Promise<void> {
  const originalZip = await JSZip.loadAsync(await fs.readFile(originalPath));
  const convertedZip = await JSZip.loadAsync(await fs.readFile(convertedPath));

  const originalFile = originalZip.file(fileName);
  const convertedFile = convertedZip.file(fileName);

  expect(originalFile).not.toBeNull();
  expect(convertedFile).not.toBeNull();

  const originalBuffer = await originalFile!.async('nodebuffer');
  const convertedBuffer = await convertedFile!.async('nodebuffer');

  // 檢查檔案大小
  expect(convertedBuffer.length).toBe(originalBuffer.length);

  // 檢查內容完全相同
  expect(Buffer.compare(originalBuffer, convertedBuffer)).toBe(0);
}
