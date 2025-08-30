#!/bin/bash

echo "=== EPUB 簡繁轉換工具安裝測試 ==="
echo

# 檢查 Node.js
echo "1. 檢查 Node.js..."
if command -v node >/dev/null 2>&1; then
    echo "✅ Node.js 已安裝: $(node --version)"
else
    echo "❌ Node.js 未安裝，請先安裝 Node.js"
    exit 1
fi

# 檢查 npm
echo "2. 檢查 npm..."
if command -v npm >/dev/null 2>&1; then
    echo "✅ npm 已安裝: $(npm --version)"
else
    echo "❌ npm 未安裝"
    exit 1
fi

# 測試 npx 方法
echo "3. 測試 npx 方法..."
if npx epub-chinese-converter --version >/dev/null 2>&1; then
    echo "✅ npx 方法可用: $(npx epub-chinese-converter --version)"
else
    echo "❌ npx 方法失敗"
fi

# 檢查全域安裝
echo "4. 檢查全域安裝..."
if command -v epub-convert >/dev/null 2>&1; then
    echo "✅ 全域命令可用: $(epub-convert --version)"
else
    echo "⚠️  全域命令不可用，但可以使用 npx 方法"
fi

# 檢查 npm 全域路徑
echo "5. npm 配置..."
echo "   全域路徑: $(npm config get prefix)"
echo "   PATH 包含: $PATH"

echo
echo "=== 測試完成 ==="
echo
echo "推薦使用方法："
echo "npx epub-chinese-converter 你的書.epub"