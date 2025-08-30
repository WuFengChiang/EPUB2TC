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
- 📝 **智慧檔名**: 自動將輸出檔案名稱轉換為繁體中文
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

# 使用預設輸出檔名 (檔案名稱會自動轉換為繁體中文並加上 _tc 後綴)
epub-convert 三体.epub
# 輸出：三體_tc.epub

# 詳細模式
epub-convert input.epub -o output.epub --verbose
```

### 批次處理 (Batch Processing)

批次處理功能支援同時轉換多個 EPUB 檔案，提供並行處理以提高效率。

```bash
# 處理目錄中的所有 EPUB 檔案
epub-convert ./books/ -o ./converted/ --batch

# 處理多個指定檔案
epub-convert book1.epub book2.epub book3.epub --batch

# 使用自訂並行數量 (預設為 3)
epub-convert ./books/ --batch --max-concurrency 5

# 批次處理時顯示詳細資訊
epub-convert ./books/ --batch --verbose

# 覆蓋現有檔案的批次處理
epub-convert ./books/ -o ./converted/ --batch --overwrite
```

#### 批次處理特色功能

- **🔄 並行處理**: 同時處理多個檔案，大幅提升轉換速度
- **📁 目錄掃描**: 自動遞歸掃描目錄中的所有 EPUB 檔案
- **📊 即時進度**: 顯示每個檔案的處理進度和整體進度
- **🛡️ 錯誤恢復**: 單個檔案失敗不影響其他檔案的處理
- **📈 詳細報告**: 提供完整的處理統計和摘要報告

#### 批次處理輸出範例

```
📊 批次處理完成！

📁 處理結果: 8/10 檔案成功 (80.0%)
✅ 成功: 8 個檔案
❌ 失敗: 2 個檔案
⏭️  跳過: 0 個檔案

⏱️  總處理時間: 45.2 秒
📊 總轉換字符: 2,847,392 個
📈 平均轉換率: 85.3%
🚀 處理速度: 62,984 字符/秒

⚠️  總錯誤: 2 個
💡 總警告: 5 個
```

### 命令列選項 (Command Line Options)

```
Usage: epub-convert [options] <input...>

Arguments:
  input                           輸入的EPUB檔案路徑 (可指定多個檔案或目錄)

Options:
  -V, --version                   顯示版本資訊
  -i, --input <files...>          輸入檔案路徑 (可指定多個)
  -o, --output <path>             輸出檔案路徑或目錄
  -v, --verbose                   顯示詳細處理資訊
  -b, --batch                     批次處理模式
  --overwrite                     覆蓋現有檔案
  -s, --silent                    靜默模式 (不顯示進度條)
  -c, --max-concurrency <number>  最大並行處理數量 (預設: 4)
  --output-format <format>        輸出格式 (text|json)
  --log-level <level>             日誌級別 (error|warn|info|debug)
  -h, --help                      顯示幫助資訊
```

#### 選項說明

- **`--batch`**: 啟用批次處理模式，適用於多檔案或目錄處理
- **`--max-concurrency`**: 設定同時處理的檔案數量，數值越高處理越快但消耗更多資源
- **`--output-format`**: 選擇輸出格式，`json` 格式適合程式化處理結果
- **`--silent`**: 靜默模式，不顯示進度條，適合在腳本中使用
- **`--log-level`**: 控制日誌詳細程度，`debug` 可查看最詳細的處理資訊

## 📖 範例 (Examples)

### 單檔案轉換

```bash
# 基本轉換
epub-convert "三体.epub" -o "三體_繁體.epub"

# 使用自動檔名轉換 (檔案名稱會自動轉換為繁體中文)
epub-convert "三体.epub"
# 輸出：三體_tc.epub

# 詳細模式查看轉換統計
epub-convert "三体.epub" --verbose
```

### 批次轉換

```bash
# 轉換整個目錄
epub-convert ./simplified-books/ -o ./traditional-books/ --batch

# 轉換多個指定檔案
epub-convert book1.epub book2.epub book3.epub --batch --verbose

# 高效能批次處理 (使用 8 個並行處理)
epub-convert ./large-library/ -o ./converted/ --batch -c 8

# 靜默批次處理 (適合腳本使用)
epub-convert ./books/ --batch --silent --output-format json > results.json

# 遞歸處理子目錄中的所有 EPUB 檔案
epub-convert ./nested-books/ -o ./output/ --batch --verbose
```

#### 批次處理最佳實踐

1. **效能調優**: 根據系統資源調整 `--max-concurrency` 參數
   - 一般電腦: 3-4 個並行處理
   - 高效能電腦: 6-8 個並行處理
   - 伺服器環境: 可設定更高數值

2. **大量檔案處理**: 處理大量檔案時建議使用靜默模式
   ```bash
   epub-convert ./huge-library/ --batch --silent --log-level warn
   ```

3. **結果追蹤**: 使用 JSON 輸出格式便於後續處理
   ```bash
   epub-convert ./books/ --batch --output-format json | jq '.summary'
   ```

### 進階用法

```bash
# 覆蓋現有檔案
epub-convert input.epub -o existing.epub --overwrite

# 組合多個選項
epub-convert ./books/ -o ./output/ --batch --verbose --overwrite

# 高效能批次處理配置
epub-convert ./library/ -o ./converted/ \
  --batch \
  --max-concurrency 6 \
  --overwrite \
  --verbose

# 腳本友善的靜默處理
epub-convert ./books/ --batch --silent --output-format json > conversion-log.json

# 除錯模式 (查看詳細處理過程)
epub-convert problematic.epub --verbose --log-level debug

# 處理特定檔案類型 (配合 shell 萬用字元)
epub-convert ./books/*.epub --batch -o ./converted/
```

#### 批次處理進階功能

**1. 智慧檔案跳過**
- 自動跳過已存在的輸出檔案 (除非使用 `--overwrite`)
- 自動跳過非 EPUB 格式檔案
- 顯示跳過原因和建議

**2. 錯誤恢復機制**
- 單個檔案失敗不影響其他檔案處理
- 詳細記錄每個檔案的處理結果
- 提供失敗檔案的錯誤診斷資訊

**3. 資源管理**
- 智慧記憶體管理，避免大檔案造成記憶體不足
- 可調整的並行處理數量
- 自動清理臨時檔案

**4. 進度監控**
- 即時顯示整體進度和個別檔案進度
- 預估剩餘處理時間
- 處理速度統計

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
- **進度顯示**: cli-progress
- **測試框架**: Jest
- **建置工具**: esbuild

### 批次處理技術特色

- **並行處理**: 基於 Promise.allSettled 的並行處理架構
- **記憶體管理**: 智慧記憶體使用，避免大檔案記憶體溢出
- **錯誤隔離**: 單檔案錯誤不影響其他檔案處理
- **進度追蹤**: 即時進度顯示和統計資訊
- **資源監控**: 自動調節處理速度避免系統過載

### 效能指標

- **處理速度**: 平均 50,000-100,000 字符/秒 (依硬體而定)
- **並行能力**: 支援 1-16 個並行處理 (建議 3-8 個)
- **記憶體使用**: 每個檔案約 10-50MB 記憶體佔用
- **支援檔案大小**: 單檔最大 500MB，批次處理無總大小限制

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

#### 批次處理問題

**問題**: 批次處理時部分檔案失敗
**解決方案**:
```bash
# 使用詳細模式查看失敗原因
epub-convert ./books/ --batch --verbose

# 降低並行數量避免資源競爭
epub-convert ./books/ --batch --max-concurrency 2

# 使用 JSON 輸出格式查看詳細結果
epub-convert ./books/ --batch --output-format json | jq '.results[] | select(.success == false)'
```

**問題**: 批次處理速度過慢
**解決方案**:
```bash
# 增加並行處理數量 (根據 CPU 核心數調整)
epub-convert ./books/ --batch --max-concurrency 8

# 使用靜默模式減少輸出開銷
epub-convert ./books/ --batch --silent

# 確保有足夠的磁碟空間和記憶體
df -h  # 檢查磁碟空間
free -h  # 檢查記憶體使用量
```

**問題**: 記憶體不足或系統資源耗盡
**解決方案**:
```bash
# 降低並行處理數量
epub-convert ./books/ --batch --max-concurrency 1

# 分批處理大量檔案
find ./books -name "*.epub" | head -50 | xargs epub-convert --batch

# 監控系統資源使用情況
top -p $(pgrep -f epub-convert)
```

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

