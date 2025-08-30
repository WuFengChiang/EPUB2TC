#!/bin/bash

echo "=== 最終安裝測試（模擬用戶操作） ==="
echo

# 模擬用戶遇到的問題：先嘗試錯誤的安裝
echo "1. 模擬用戶的原始問題..."
npm uninstall -g epub-chinese-converter 2>/dev/null || true

# 按照 README 的修復步驟
echo "2. 按照 README 修復步驟..."

# 修復 npm 權限
echo "   修復 npm 權限..."
sudo chown -R $(whoami) ~/.npm 2>/dev/null || true

# 清理快取
echo "   清理快取..."
npm cache clean --force

# 設定正確的 npm 路徑
echo "   設定 npm 路徑..."
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# 更新 PATH
echo "   更新 PATH..."
export PATH=~/.npm-global/bin:$PATH

# 從本地包安裝（模擬從 npm registry 安裝）
echo "3. 安裝工具..."
npm install -g ./epub-chinese-converter-1.0.2.tgz

# 測試安裝
echo "4. 測試安裝..."
if command -v epub-convert >/dev/null 2>&1; then
    echo "✅ 全域命令可用: $(epub-convert --version)"
    
    # 創建測試檔案
    echo "5. 創建測試 EPUB 檔案..."
    node -e "
    const fs = require('fs');
    const JSZip = require('jszip');
    
    async function createTestEpub() {
      const zip = new JSZip();
      zip.file('mimetype', 'application/epub+zip');
      zip.folder('META-INF');
      zip.file('META-INF/container.xml', \`<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<container version=\"1.0\" xmlns=\"urn:oasis:names:tc:opendocument:xmlns:container\">
  <rootfiles>
    <rootfile full-path=\"content.opf\" media-type=\"application/oebps-package+xml\"/>
  </rootfiles>
</container>\`);
      zip.file('content.opf', \`<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<package version=\"3.0\" xmlns=\"http://www.idpf.org/2007/opf\">
  <metadata xmlns:dc=\"http://purl.org/dc/elements/1.1/\">
    <dc:title>测试书籍</dc:title>
    <dc:creator>测试作者</dc:creator>
    <dc:language>zh</dc:language>
  </metadata>
  <manifest>
    <item id=\"chapter1\" href=\"chapter1.xhtml\" media-type=\"application/xhtml+xml\"/>
  </manifest>
  <spine>
    <itemref idref=\"chapter1\"/>
  </spine>
</package>\`);
      zip.file('chapter1.xhtml', \`<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<!DOCTYPE html>
<html xmlns=\"http://www.w3.org/1999/xhtml\">
<head>
  <title>第一章</title>
</head>
<body>
  <h1>第一章</h1>
  <p>这是一个测试章节，包含简体中文内容。</p>
  <p>测试文字：国家、学习、会议、说话。</p>
</body>
</html>\`);
      const content = await zip.generateAsync({type: 'nodebuffer'});
      fs.writeFileSync('测试书籍.epub', content);
      console.log('✅ 測試檔案已創建: 测试书籍.epub');
    }
    
    createTestEpub().catch(console.error);
    "
    
    # 測試轉換
    echo "6. 測試轉換功能..."
    epub-convert 测试书籍.epub
    
    if [ -f "測試書籍_tc.epub" ]; then
        echo "✅ 轉換成功！檔案名稱已轉換為繁體中文: 測試書籍_tc.epub"
        echo "🎉 所有功能正常工作！"
    else
        echo "❌ 轉換失敗"
    fi
    
    # 清理測試檔案
    rm -f 测试书籍.epub 測試書籍_tc.epub
    
else
    echo "❌ 全域命令不可用"
    echo "但用戶仍可使用本地執行："
    echo "  node dist/cli/index.js 你的書.epub"
fi

echo
echo "=== 測試完成 ==="