# EPUB Chinese Converter

[![CI/CD Pipeline](https://github.com/your-org/epub-chinese-converter/workflows/CI%2FCD%20Pipeline/badge.svg)](https://github.com/your-org/epub-chinese-converter/actions)
[![npm version](https://badge.fury.io/js/epub-chinese-converter.svg)](https://badge.fury.io/js/epub-chinese-converter)
[![codecov](https://codecov.io/gh/your-org/epub-chinese-converter/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/epub-chinese-converter)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

一個命令列工具，用於將簡體中文 EPUB 電子書檔案轉換為繁體中文版本。

A command-line tool for converting Simplified Chinese EPUB files to Traditional Chinese.

## ✨ 特色功能 (Features)

- 🔄 **準確轉換**: 使用 OpenCC 進行高品質的簡繁轉換
- 📚 **保持格式**: 完整保留 EPUB 結構、樣式和元數據
- ⚡ **批次處理**: 支援多檔案和目錄批次轉換
- 📊 **進度顯示**: 即時顯示轉換進度和統計資訊
- 🛡️ **錯誤處理**: 完善的錯誤處理和恢復機制
- 🎯 **CLI 友善**: 直觀的命令列介面

## 📦 安裝 (Installation)

### 全域安裝 (Global Installation)

```bash
npm install -g epub-chinese-converter
```

### 使用 npx (無需安裝)

```bash
npx epub-chinese-converter input.epub -o output.epub
```

### 系統需求 (Requirements)

- Node.js 18.0.0 或更高版本
- npm 或 yarn

## 🚀 使用方法 (Usage)

### 基本用法 (Basic Usage)

```bash
# 轉換單一檔案
epub-convert input.epub -o output.epub

# 使用預設輸出檔名 (會自動加上 _tc 後綴)
epub-convert input.epub

# 詳細模式
epub-convert input.epub -o output.epub --verbose
```

### 批次處理 (Batch Processing)

```bash
# 處理目錄中的所有 EPUB 檔案
epub-convert ./books/ -o ./converted/ --batch

# 處理多個指定檔案
epub-convert book1.epub book2.epub book3.epub --batch
```

### 命令列選項 (Command Line Options)

```
Usage: epub-convert [options] <input...>

Options:
  -o, --output <path>     輸出檔案路徑或目錄
  -v, --verbose          顯示詳細轉換資訊
  -b, --batch            批次處理模式
  --overwrite            覆蓋現有檔案
  -h, --help             顯示幫助資訊
  --version              顯示版本資訊
```

## 📖 範例 (Examples)

### 單檔案轉換

```bash
# 基本轉換
epub-convert "三體.epub" -o "三體_繁體.epub"

# 詳細模式查看轉換統計
epub-convert "三體.epub" --verbose
```

### 批次轉換

```bash
# 轉換整個目錄
epub-convert ./simplified-books/ -o ./traditional-books/ --batch

# 轉換多個指定檔案
epub-convert book1.epub book2.epub book3.epub --batch --verbose
```

### 進階用法

```bash
# 覆蓋現有檔案
epub-convert input.epub -o existing.epub --overwrite

# 組合多個選項
epub-convert ./books/ -o ./output/ --batch --verbose --overwrite
```

## 🔧 開發 (Development)

### 本地開發設定

```bash
# 複製專案
git clone https://github.com/your-org/epub-chinese-converter.git
cd epub-chinese-converter

# 安裝依賴
npm install

# 開發模式執行
npm run dev -- input.epub -o output.epub

# 建置專案
npm run build

# 執行測試
npm test

# 執行測試並產生覆蓋率報告
npm run test:coverage
```

### 專案結構

```
src/
├── cli/           # CLI 介面
├── core/          # 核心處理邏輯
├── models/        # 型別定義
├── utils/         # 工具函數
└── types/         # 全域型別

tests/             # 測試檔案
├── core/          # 核心功能測試
├── utils/         # 工具函數測試
└── fixtures/      # 測試資料
```

### 可用腳本

```bash
npm run build          # 建置專案
npm run build:dev      # 開發建置 (含 source map)
npm run test           # 執行測試
npm run test:watch     # 監視模式測試
npm run test:coverage  # 測試覆蓋率
npm run lint           # 程式碼檢查
npm run format         # 程式碼格式化
npm run typecheck      # 型別檢查
```

## 🧪 測試 (Testing)

專案包含完整的測試套件：

```bash
# 執行所有測試
npm test

# 監視模式
npm run test:watch

# 產生覆蓋率報告
npm run test:coverage

# CI 模式測試
npm run test:ci
```

## 📋 技術規格 (Technical Specifications)

- **語言**: TypeScript 5.x
- **運行環境**: Node.js 18+
- **簡繁轉換**: OpenCC-js
- **EPUB 處理**: JSZip
- **HTML 解析**: Cheerio
- **CLI 框架**: Commander.js
- **測試框架**: Jest
- **建置工具**: esbuild

## 🤝 貢獻 (Contributing)

歡迎貢獻！請遵循以下步驟：

1. Fork 此專案
2. 建立功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交變更 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

### 開發指南

- 遵循現有的程式碼風格
- 為新功能添加測試
- 更新相關文件
- 確保所有測試通過

## 📄 授權 (License)

本專案採用 MIT 授權條款 - 詳見 [LICENSE](LICENSE) 檔案。

## 🐛 問題回報 (Bug Reports)

如果發現問題，請在 [GitHub Issues](https://github.com/your-org/epub-chinese-converter/issues) 回報。

## 📚 更新日誌 (Changelog)

詳見 [CHANGELOG.md](CHANGELOG.md) 檔案。

## 🙏 致謝 (Acknowledgments)

- [OpenCC](https://github.com/BYVoid/OpenCC) - 優秀的中文簡繁轉換工具
- [JSZip](https://stuk.github.io/jszip/) - JavaScript ZIP 檔案處理
- [Cheerio](https://cheerio.js.org/) - 伺服器端 jQuery 實作

## Installation

```bash
npm install -g epub-chinese-converter
```

## Usage

```bash
epub-convert input.epub -o output.epub
```

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build the project
npm run build

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

## Requirements

- Node.js 18+
- TypeScript 5+

## License

MIT