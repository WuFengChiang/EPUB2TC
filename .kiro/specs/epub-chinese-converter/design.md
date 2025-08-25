# 設計文件

## 概述

本專案將使用TypeScript開發一個命令列工具，用於將簡體中文EPUB檔案轉換為繁體中文。該工具將基於Node.js環境運行，使用現代的TypeScript技術棧，包括強型別檢查、模組化架構和完善的錯誤處理機制。

## 架構

### 技術棧
- **語言**: TypeScript 5.x
- **運行環境**: Node.js 18+
- **CLI框架**: Commander.js - 用於命令列參數解析
- **EPUB處理**: JSZip - 用於ZIP檔案操作（EPUB本質上是ZIP檔案）
- **HTML/XML解析**: Cheerio - 用於解析和操作EPUB內的HTML內容
- **簡繁轉換**: OpenCC-js - JavaScript版本的OpenCC簡繁轉換庫
- **進度顯示**: CLI-progress - 用於顯示處理進度
- **檔案系統**: Node.js fs/promises - 異步檔案操作
- **日誌**: Winston - 結構化日誌記錄
- **測試**: Jest - 單元測試和整合測試
- **建置工具**: TSC + esbuild - TypeScript編譯和打包

### 專案結構
```
src/
├── cli/
│   ├── index.ts           # CLI入口點
│   ├── commands.ts        # 命令定義
│   └── options.ts         # CLI選項定義
├── core/
│   ├── epub-processor.ts  # EPUB檔案處理核心
│   ├── converter.ts       # 簡繁轉換核心
│   └── validator.ts       # 檔案驗證
├── models/
│   ├── epub.ts           # EPUB相關型別定義
│   ├── conversion.ts     # 轉換相關型別定義
│   └── cli-options.ts    # CLI選項型別定義
├── utils/
│   ├── file-utils.ts     # 檔案操作工具
│   ├── progress.ts       # 進度顯示工具
│   └── logger.ts         # 日誌工具
└── types/
    └── index.ts          # 全域型別定義
```

## 元件和介面

### 1. CLI介面層 (cli/)

#### CLIOptions 介面
```typescript
interface CLIOptions {
  input: string | string[];      // 輸入檔案路徑
  output?: string;               // 輸出路徑或檔案名稱
  verbose?: boolean;             // 詳細輸出
  batch?: boolean;               // 批次處理模式
  overwrite?: boolean;           // 覆蓋現有檔案
}
```

#### CommandHandler 類別
負責處理CLI命令和參數解析，將使用者輸入轉換為內部處理格式。

### 2. 核心處理層 (core/)

#### EPUBProcessor 類別
```typescript
class EPUBProcessor {
  async processFile(inputPath: string, outputPath: string): Promise<ConversionResult>
  async validateEPUB(filePath: string): Promise<ValidationResult>
  private async extractEPUB(buffer: Buffer): Promise<EPUBContent>
  private async rebuildEPUB(content: EPUBContent): Promise<Buffer>
}
```

#### ChineseConverter 類別
```typescript
class ChineseConverter {
  async convertText(text: string): Promise<string>
  async convertHTML(html: string): Promise<string>
  getConversionStats(): ConversionStats
}
```

#### EPUBValidator 類別
```typescript
class EPUBValidator {
  async validateStructure(content: EPUBContent): Promise<ValidationResult>
  async validateMetadata(metadata: EPUBMetadata): Promise<boolean>
  private checkRequiredFiles(files: Map<string, Buffer>): boolean
}
```

### 3. 批次處理器 (core/)

#### BatchProcessor 類別
```typescript
class BatchProcessor {
  async processBatch(inputs: string[], options: ProcessingOptions): Promise<BatchResult>
  private async processDirectory(dirPath: string): Promise<string[]>
  private async generateReport(results: ConversionResult[]): Promise<string>
}
```

## 資料模型

### EPUB相關模型
```typescript
interface EPUBContent {
  files: Map<string, Buffer>;           // 檔案內容映射
  metadata: EPUBMetadata;               // 元數據
  manifest: ManifestItem[];             // 檔案清單
  spine: SpineItem[];                   // 閱讀順序
  toc: TOCItem[];                       // 目錄結構
}

interface EPUBMetadata {
  title: string;
  author: string;
  language: string;
  identifier: string;
  publisher?: string;
  description?: string;
}

interface ManifestItem {
  id: string;
  href: string;
  mediaType: string;
}
```

### 轉換相關模型
```typescript
interface ConversionResult {
  success: boolean;
  inputPath: string;
  outputPath: string;
  stats: ConversionStats;
  errors: ConversionError[];
  warnings: string[];
}

interface ConversionStats {
  totalCharacters: number;
  convertedCharacters: number;
  conversionRate: number;
  processingTime: number;
  filesProcessed: number;
}

interface ConversionError {
  type: 'VALIDATION' | 'CONVERSION' | 'IO' | 'UNKNOWN';
  message: string;
  file?: string;
  line?: number;
}
```

### 批次處理模型
```typescript
interface BatchResult {
  totalFiles: number;
  successfulFiles: number;
  failedFiles: number;
  results: ConversionResult[];
  summary: BatchSummary;
}

interface BatchSummary {
  totalProcessingTime: number;
  totalCharactersConverted: number;
  averageConversionRate: number;
}
```

## 錯誤處理

### 錯誤類型層次
```typescript
abstract class EPUBConverterError extends Error {
  abstract readonly type: string;
}

class ValidationError extends EPUBConverterError {
  readonly type = 'VALIDATION';
  constructor(message: string, public readonly filePath: string) {
    super(message);
  }
}

class ConversionError extends EPUBConverterError {
  readonly type = 'CONVERSION';
  constructor(message: string, public readonly context?: string) {
    super(message);
  }
}

class FileSystemError extends EPUBConverterError {
  readonly type = 'FILESYSTEM';
  constructor(message: string, public readonly operation: string) {
    super(message);
  }
}
```

### 錯誤處理策略
1. **檔案層級錯誤**: 記錄錯誤但繼續處理其他檔案
2. **系統層級錯誤**: 立即停止處理並報告
3. **轉換層級錯誤**: 記錄問題字符但繼續轉換
4. **驗證錯誤**: 提供詳細的問題報告和修復建議

## 測試策略

### 單元測試
- **ChineseConverter**: 測試各種簡繁轉換場景
- **EPUBProcessor**: 測試EPUB檔案解析和重建
- **EPUBValidator**: 測試各種EPUB格式驗證
- **FileUtils**: 測試檔案操作功能

### 整合測試
- **端到端轉換流程**: 使用真實EPUB檔案測試完整轉換流程
- **CLI介面測試**: 測試各種命令列參數組合
- **批次處理測試**: 測試多檔案處理場景

### 測試資料
- 建立包含各種中文內容的測試EPUB檔案
- 包含邊界情況：混合語言、特殊字符、大檔案
- 錯誤情況：損壞的EPUB、加密檔案、無效格式

### 效能測試
- 大檔案處理效能測試（>50MB）
- 批次處理效能測試（>100個檔案）
- 記憶體使用量監控

## 部署和分發

### 建置流程
1. TypeScript編譯為JavaScript
2. 使用esbuild打包為單一執行檔
3. 生成npm package
4. 支援全域安裝：`npm install -g epub-chinese-converter`

### 執行方式
```bash
# 全域安裝後
epub-convert input.epub -o output.epub

# 或使用npx
npx epub-chinese-converter input.epub -o output.epub
```

### 相依性管理
- 最小化外部相依性
- 使用bundled dependencies確保一致性
- 支援Node.js 18+的LTS版本