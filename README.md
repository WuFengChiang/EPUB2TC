# EPUB Chinese Converter

[![CI/CD Pipeline](https://github.com/your-org/epub-chinese-converter/workflows/CI%2FCD%20Pipeline/badge.svg)](https://github.com/your-org/epub-chinese-converter/actions)
[![npm version](https://badge.fury.io/js/epub-chinese-converter.svg)](https://badge.fury.io/js/epub-chinese-converter)
[![codecov](https://codecov.io/gh/your-org/epub-chinese-converter/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/epub-chinese-converter)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

一個命令列工具，用於將簡體中文 EPUB 電子書檔案轉換為繁體中文版本。

A command-line tool for converting Simplified Chinese EPUB files to Traditional Chinese.

## 📝 重要說明 (Important Notes)

- **套件名稱 (Package Name)**: `epub-chinese-converter`
- **CLI 命令 (CLI Command)**: `epub-convert`
- **安裝方式**: `npm install -g epub-chinese-converter`
- **使用方式**: `epub-convert input.epub -o output.epub`

> ⚠️ **注意**: 如果遇到 `epub-convert: command not found` 錯誤，請確保已正確安裝套件並重新載入終端機。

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

> 💡 **提示**: 如果您之前安裝過舊版本，建議先解除安裝後重新安裝以確保使用最新修復版本。詳見下方「重新安裝步驟」。

### 使用 npx (無需安裝)

```bash
npx epub-chinese-converter input.epub -o output.epub
```

注意：使用 npx 時套件名稱是 `epub-chinese-converter`，但安裝後的命令是 `epub-convert`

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

# 測試本地 CLI 安裝
npm pack
npm install -g ./epub-chinese-converter-*.tgz
epub-convert --help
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

## 🔧 故障排除 (Troubleshooting)

### 常見問題

#### `epub-convert: command not found`

如果遇到此錯誤，請嘗試以下解決方案：

1. **確認已正確安裝**:
   ```bash
   npm install -g epub-chinese-converter
   ```

2. **檢查全域安裝路徑**:
   ```bash
   npm list -g epub-chinese-converter
   ```

3. **重新載入終端機**:
   ```bash
   # 重新載入 shell 配置
   source ~/.bashrc  # 或 ~/.zshrc
   ```

4. **檢查 PATH 環境變數**:
   ```bash
   echo $PATH
   npm config get prefix
   ```

5. **使用完整路徑執行**:
   ```bash
   $(npm config get prefix)/bin/epub-convert --help
   ```

#### 權限問題

如果遇到權限錯誤：

```bash
# macOS/Linux
sudo npm install -g epub-chinese-converter

# 或設定 npm 全域目錄
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

#### 版本確認

**確認您使用的是最新修復版本**:
```bash
# 檢查版本號
epub-convert --version

# 應該顯示 1.0.2 或更高版本
# 如果顯示 1.0.0 或更低版本，請按照上述重新安裝步驟操作
```

**版本差異說明**:
- **v1.0.0**: 初始版本，存在二進位檔案損壞問題
- **v1.0.2**: 修復版本，完全解決封面圖片和媒體檔案損壞問題
- **v1.0.2+**: 持續改進版本

#### 轉換後檔案問題

**問題**: 轉換後封面圖或其他圖片遺失或損壞
**解決方案**:
- ✅ **已完全修復**: v1.0.2版本已修復二進位檔案損壞問題
- 所有圖片、音訊、影片等檔案都會完整保留，不會被損壞
- **重要**: 如果仍遇到此問題，請確認您使用的是 v1.0.2 或更高版本
- 使用驗證腳本檢查: `node scripts/verify-epub.js 原始檔案.epub 轉換檔案.epub`
- 如果仍有問題，請使用 `--verbose` 選項查看詳細日誌

**問題**: 轉換後的檔案無法開啟
**解決方案**:
- 檢查原始檔案是否為有效的 EPUB 格式
- 確保檔案沒有 DRM 保護
- 嘗試使用 `--verbose` 選項查看詳細錯誤訊息

#### 檔案完整性檢查

使用內建的驗證腳本來檢查轉換後的檔案完整性:

```bash
# 驗證單個檔案
node scripts/verify-epub.js 轉換後的檔案.epub

# 比較原始檔案和轉換後檔案
node scripts/verify-epub.js 原始檔案.epub 轉換後檔案.epub
```

驗證腳本會檢查:
- 必要檔案是否存在
- 圖片檔案是否完整保留
- 封面圖是否正確識別
- 檔案結構是否完整

#### 重新安裝步驟

如果遇到版本問題或需要重新安裝，請按照以下步驟：

**步驟 1: 完全移除舊版本**
```bash
# 解除安裝全域套件
npm uninstall -g epub-chinese-converter

# 確認命令已移除
which epub-convert  # 應該顯示找不到命令
```

**步驟 2: 從源碼重新安裝 (推薦)**
```bash
# 進入專案目錄
cd epub-chinese-converter

# 建置專案
npm run build

# 打包並安裝
npm pack
npm install -g ./epub-chinese-converter-*.tgz

# 驗證安裝
epub-convert --version
epub-convert --help
```

**步驟 3: 測試功能**
```bash
# 測試基本功能 (需要有 EPUB 檔案)
epub-convert your-book.epub --output converted-book.epub --overwrite
```

#### 替代安裝方法

如果全域安裝有問題，可以使用以下方法：

**方法 1: 使用 npx**
```bash
# 直接使用 npx 執行
npx epub-chinese-converter input.epub -o output.epub

# 或本地安裝後使用 npx
npm install epub-chinese-converter
npx epub-convert input.epub -o output.epub
```

**方法 2: 本地開發安裝 (適用於開發者)**
```bash
# 如果你是從源碼安裝或開發
git clone https://github.com/your-org/epub-chinese-converter.git
cd epub-chinese-converter
npm install
npm run build

# 建立本地套件並安裝
npm pack
npm install -g ./epub-chinese-converter-*.tgz

# 驗證安裝
epub-convert --help
```

**方法 3: 直接執行編譯後的檔案**
```bash
# 如果已經建置專案
chmod +x dist/cli/index.js
./dist/cli/index.js --help

# 或使用 node 執行
node dist/cli/index.js your-book.epub -o output.epub
```

## 🐛 問題回報 (Bug Reports)

如果發現問題，請在 [GitHub Issues](https://github.com/your-org/epub-chinese-converter/issues) 回報。

## 📚 更新日誌 (Changelog)

詳見 [CHANGELOG.md](CHANGELOG.md) 檔案。

## 🙏 致謝 (Acknowledgments)

- [OpenCC](https://github.com/BYVoid/OpenCC) - 優秀的中文簡繁轉換工具
- [JSZip](https://stuk.github.io/jszip/) - JavaScript ZIP 檔案處理
- [Cheerio](https://cheerio.js.org/) - 伺服器端 jQuery 實作

