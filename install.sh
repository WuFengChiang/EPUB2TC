#!/bin/bash

set -e

echo "=== EPUB 簡繁轉換工具安裝腳本 ==="
echo

# 檢查作業系統
OS="$(uname -s)"
case "${OS}" in
    Linux*)     MACHINE=Linux;;
    Darwin*)    MACHINE=Mac;;
    CYGWIN*)    MACHINE=Cygwin;;
    MINGW*)     MACHINE=MinGw;;
    *)          MACHINE="UNKNOWN:${OS}"
esac

echo "檢測到作業系統: $MACHINE"

# 檢查 Node.js
if ! command -v node >/dev/null 2>&1; then
    echo "❌ 錯誤: 未安裝 Node.js"
    echo "請先安裝 Node.js: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"

# 檢查 npm
if ! command -v npm >/dev/null 2>&1; then
    echo "❌ 錯誤: 未安裝 npm"
    exit 1
fi

echo "✅ npm 版本: $(npm --version)"

# 修復 npm 權限（macOS/Linux）
if [[ "$MACHINE" == "Mac" || "$MACHINE" == "Linux" ]]; then
    echo "🔧 修復 npm 權限..."
    
    # 修復 npm 快取權限
    if [ -d ~/.npm ]; then
        sudo chown -R $(whoami) ~/.npm 2>/dev/null || true
    fi
    
    # 設定 npm 使用用戶目錄
    mkdir -p ~/.npm-global
    npm config set prefix '~/.npm-global'
    
    # 更新 PATH
    if [[ "$SHELL" == *"zsh"* ]]; then
        echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.zshrc
        echo "已更新 ~/.zshrc"
    else
        echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
        echo "已更新 ~/.bashrc"
    fi
    
    # 立即應用 PATH 變更
    export PATH=~/.npm-global/bin:$PATH
fi

# 清理舊版本
echo "🧹 清理舊版本..."
npm uninstall -g epub-chinese-converter 2>/dev/null || true

# 清理快取
echo "🧹 清理 npm 快取..."
npm cache clean --force

# 安裝新版本
echo "📦 安裝 EPUB 簡繁轉換工具..."
if [ -f "./epub-chinese-converter-1.0.2.tgz" ]; then
    npm install -g ./epub-chinese-converter-1.0.2.tgz
else
    npm install -g epub-chinese-converter
fi

# 驗證安裝
echo "✅ 驗證安裝..."
if command -v epub-convert >/dev/null 2>&1; then
    echo "🎉 安裝成功！版本: $(epub-convert --version)"
    echo
    echo "使用方法："
    echo "  epub-convert 你的書.epub"
    echo "  epub-convert ./書籍資料夾/ --batch"
else
    echo "⚠️  全域命令安裝可能有問題，但你可以使用 npx："
    echo "  npx epub-chinese-converter 你的書.epub"
fi

echo
echo "=== 安裝完成 ==="
echo
echo "如果遇到問題，請："
echo "1. 重新開啟終端機"
echo "2. 或使用: npx epub-chinese-converter 你的書.epub"
echo "3. 查看完整文件: https://github.com/wuufone/epub-chinese-converter"