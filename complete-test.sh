#!/bin/bash

set -e

echo "=== EPUB 簡繁轉換工具完整測試 ==="
echo

# 清理之前的測試檔案
echo "🧹 清理測試環境..."
rm -f 测试书籍.epub 測試書籍_tc.epub 测试*.epub 測試*.epub

# 創建測試 EPUB 檔案
echo "📚 創建測試 EPUB 檔案..."
node create-test-epub.js

# 測試 1: 直接使用編譯後的檔案
echo
echo "🧪 測試 1: 直接使用編譯後的檔案"
node dist/cli/index.js 测试书籍.epub --verbose

if [ -f "測試書籍_tc.epub" ]; then
    echo "✅ 測試 1 通過：檔案轉換成功，檔案名稱正確轉換為繁體中文"
    rm -f 測試書籍_tc.epub
else
    echo "❌ 測試 1 失敗：轉換檔案未生成"
    exit 1
fi

# 測試 2: 測試批次處理
echo
echo "🧪 測試 2: 批次處理功能"
mkdir -p test-books
cp 测试书籍.epub test-books/
node create-test-epub.js
mv 测试书籍.epub test-books/另一本测试书.epub

node dist/cli/index.js test-books/ --batch --verbose

if [ -f "test-books/測試書籍_tc.epub" ] && [ -f "test-books/另一本測試書_tc.epub" ]; then
    echo "✅ 測試 2 通過：批次處理成功，所有檔案名稱正確轉換"
    rm -rf test-books
else
    echo "❌ 測試 2 失敗：批次處理未完成"
    ls -la test-books/
    exit 1
fi

# 測試 3: 指定輸出檔名
echo
echo "🧪 測試 3: 指定輸出檔名"
node create-test-epub.js
node dist/cli/index.js 测试书籍.epub -o 我的繁體書.epub --verbose

if [ -f "我的繁體書.epub" ]; then
    echo "✅ 測試 3 通過：指定輸出檔名成功"
    rm -f 我的繁體書.epub
else
    echo "❌ 測試 3 失敗：指定輸出檔名未生成"
    exit 1
fi

# 測試 4: 測試幫助和版本資訊
echo
echo "🧪 測試 4: 幫助和版本資訊"
VERSION=$(node dist/cli/index.js --version)
if [ "$VERSION" = "1.0.2" ]; then
    echo "✅ 測試 4a 通過：版本資訊正確 ($VERSION)"
else
    echo "❌ 測試 4a 失敗：版本資訊錯誤 ($VERSION)"
    exit 1
fi

HELP_OUTPUT=$(node dist/cli/index.js --help)
if echo "$HELP_OUTPUT" | grep -q "將簡體中文EPUB檔案轉換為繁體中文"; then
    echo "✅ 測試 4b 通過：幫助資訊正確顯示"
else
    echo "❌ 測試 4b 失敗：幫助資訊不正確"
    exit 1
fi

# 測試 5: 錯誤處理
echo
echo "🧪 測試 5: 錯誤處理"
if ! node dist/cli/index.js non-existent-file.epub 2>/dev/null; then
    echo "✅ 測試 5 通過：正確處理不存在的檔案"
else
    echo "❌ 測試 5 失敗：未正確處理錯誤"
    exit 1
fi

# 清理測試檔案
echo
echo "🧹 清理測試檔案..."
rm -f 测试书籍.epub 測試書籍_tc.epub create-test-epub.js

echo
echo "🎉 所有測試通過！EPUB 簡繁轉換工具功能正常。"
echo
echo "功能驗證："
echo "✅ 單檔案轉換"
echo "✅ 批次處理"
echo "✅ 檔案名稱自動轉換為繁體中文"
echo "✅ 指定輸出檔名"
echo "✅ 版本和幫助資訊"
echo "✅ 錯誤處理"
echo
echo "工具已準備好供用戶使用！"