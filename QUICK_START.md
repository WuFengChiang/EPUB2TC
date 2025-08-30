# 🚀 EPUB 簡繁轉換工具 - 快速開始

## 30 秒快速上手

### 第一步：確認 Node.js 已安裝

打開終端機（命令提示字元），輸入：

```bash
node --version
```

如果看到版本號（如 `v18.17.0`），表示已安裝。如果沒有，請到 [nodejs.org](https://nodejs.org/) 下載安裝。

### 第二步：轉換你的 EPUB 檔案

```bash
# 轉換單個檔案（最簡單）
npx epub-chinese-converter 你的書.epub

# 批次轉換整個資料夾
npx epub-chinese-converter ./我的書籍/ --batch
```

就這麼簡單！🎉

## 常見使用場景

### 場景 1：轉換單本書
```bash
npx epub-chinese-converter "三体.epub"
# 輸出：三體_tc.epub
```

### 場景 2：批次轉換多本書
```bash
npx epub-chinese-converter ./我的書庫/ --batch
# 會轉換資料夾中所有的 .epub 檔案
```

### 場景 3：指定輸出檔名
```bash
npx epub-chinese-converter "三体.epub" -o "三體完整版.epub"
```

### 場景 4：查看轉換過程
```bash
npx epub-chinese-converter "三体.epub" --verbose
# 顯示詳細的轉換資訊
```

## 功能特色

- ✅ **檔案名稱自動轉換**：`三体.epub` → `三體_tc.epub`
- ✅ **內容完整轉換**：書籍內容、目錄、元數據全部轉換
- ✅ **格式完全保留**：圖片、樣式、排版完全不變
- ✅ **批次處理**：一次轉換整個資料夾
- ✅ **安全可靠**：不會修改原始檔案

## 遇到問題？

### 問題 1：找不到 `node` 命令
**解決方案**：請先安裝 Node.js
- 前往 [nodejs.org](https://nodejs.org/)
- 下載並安裝 LTS 版本
- 重新開啟終端機

### 問題 2：權限錯誤
**解決方案**：使用 npx 就不會有權限問題！
```bash
npx epub-chinese-converter 你的書.epub
```

### 問題 3：轉換失敗
**可能原因**：
- 檔案不是有效的 EPUB 格式
- 檔案有 DRM 保護
- 檔案損壞

**解決方案**：
```bash
# 使用詳細模式查看錯誤資訊
npx epub-chinese-converter 你的書.epub --verbose
```

## 更多功能

查看完整功能列表：
```bash
npx epub-chinese-converter --help
```

查看版本資訊：
```bash
npx epub-chinese-converter --version
```

---

**提示**：第一次使用 `npx` 時會下載工具，之後使用會很快。如果你經常使用，也可以選擇全域安裝，詳見 [README.md](README.md)。