#!/bin/bash

set -e

echo "=== 準備發布 EPUB 簡繁轉換工具 ==="
echo

# 1. 運行完整測試
echo "🧪 運行完整測試..."
./complete-test.sh

# 2. 檢查代碼品質
echo
echo "🔍 檢查代碼品質..."
npm run lint
npm run typecheck
npm run format:check

# 3. 運行單元測試
echo
echo "🧪 運行單元測試..."
npm run test:ci

# 4. 構建項目
echo
echo "🔨 構建項目..."
npm run build

# 5. 創建發布包
echo
echo "📦 創建發布包..."
npm pack

# 6. 驗證包內容
echo
echo "📋 驗證包內容..."
tar -tzf epub-chinese-converter-1.0.2.tgz | head -20

# 7. 測試本地安裝
echo
echo "🧪 測試本地安裝..."
npm install -g ./epub-chinese-converter-1.0.2.tgz

# 8. 驗證全域命令
echo
echo "✅ 驗證全域命令..."
if command -v epub-convert >/dev/null 2>&1; then
    echo "✅ 全域命令可用: $(epub-convert --version)"
    
    # 創建測試檔案並轉換
    node create-test-epub.js
    epub-convert 测试书籍.epub
    
    if [ -f "測試書籍_tc.epub" ]; then
        echo "✅ 全域安裝測試成功！"
        rm -f 测试书籍.epub 測試書籍_tc.epub
    else
        echo "❌ 全域安裝測試失敗"
        exit 1
    fi
else
    echo "❌ 全域命令不可用"
    exit 1
fi

echo
echo "🎉 發布準備完成！"
echo
echo "發布檢查清單："
echo "✅ 所有測試通過"
echo "✅ 代碼品質檢查通過"
echo "✅ 單元測試通過"
echo "✅ 構建成功"
echo "✅ 包創建成功"
echo "✅ 本地安裝測試成功"
echo "✅ 全域命令測試成功"
echo
echo "準備發布到 npm："
echo "1. 確認版本號: $(node -p "require('./package.json').version")"
echo "2. 執行: npm publish"
echo "3. 創建 GitHub Release"
echo "4. 更新文檔"
echo
echo "發布後驗證："
echo "1. npx epub-chinese-converter --version"
echo "2. npm install -g epub-chinese-converter"
echo "3. epub-convert --version"