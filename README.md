# EPUB 簡繁轉換工具

將簡體中文 EPUB 電子書轉換為繁體中文版本的命令列工具。

## 安裝使用

### 1. 安裝 Node.js

前往 [nodejs.org](https://nodejs.org/) 下載並安裝 **LTS 版本**。

### 2. 下載專案

下載此專案的 zip 檔案並解壓縮，或使用 git clone：
```bash
git clone https://github.com/WuFengChiang/EPUB2TC.git
cd EPUB2TC
```

### 3. 安裝相依套件

```bash
npm install
```

### 4. 建置專案

```bash
npm run build
```

### 5. 設定全域命令（可選）

如果想要在任何地方使用 `epub-convert` 命令，在專案目錄中執行：
```bash
# 將當前專案安裝為全域命令
npm install -g .
```

這會讓系統認識 `epub-convert` 命令，之後就能在任何資料夾中直接使用。

## 使用方法

### 基本用法

```bash
# 如果有全域安裝
epub-convert 三体.epub
# 輸出：三體_tc.epub

# 或直接執行
node dist/cli/index.js 三体.epub
```

### 批次轉換

```bash
# 轉換資料夾中所有 EPUB 檔案
epub-convert ./書籍資料夾/ --batch

# 指定輸出資料夾
epub-convert ./簡體書/ -o ./繁體書/ --batch
```

### 其他選項

```bash
# 指定輸出檔名
epub-convert 原檔案.epub -o 新檔名.epub

# 覆蓋已存在的檔案
epub-convert 檔案.epub --overwrite

# 查看詳細過程
epub-convert 檔案.epub --verbose

# 查看所有選項
epub-convert --help
```

## 常見問題

### 找不到 `epub-convert` 命令？

**方法一：直接使用（不需要全域安裝）**
```bash
node dist/cli/index.js 你的書.epub
```

**方法二：設定全域命令**
```bash
# 在專案目錄中執行
npm install -g .

# 然後就能在任何地方使用
epub-convert 你的書.epub
```

**PATH 問題解決：**

**macOS/Linux：**
```bash
echo 'export PATH="$(npm config get prefix)/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

**Windows：**
以系統管理員身分開啟命令提示字元重新安裝

### 建置失敗？

```bash
# 清理並重新安裝
rm -rf node_modules package-lock.json
npm install
npm run build
```

### 提示「使用 --overwrite 選項來覆蓋現有檔案」？

這表示輸出檔案已經存在。程式會自動：
1. 將檔案名稱轉換為繁體中文
2. 加上 `_tc` 後綴
3. 檢查該檔案是否已存在

**解決方法：**
```bash
# 覆蓋現有檔案
epub-convert 三体.epub --overwrite

# 或指定不同的輸出檔名
epub-convert 三体.epub -o 三體新版.epub
```

### 轉換失敗？

- 確認檔案是有效的 EPUB 格式
- 確認檔案沒有 DRM 保護
- 使用 `--verbose` 查看詳細錯誤訊息

## 開發

```bash
# 開發模式
npm run dev

# 執行測試
npm test

# 程式碼格式化
npm run format
```

## 功能特色

- ✅ 簡繁中文轉換
- ✅ 檔案名稱自動轉換
- ✅ 保持原有格式和圖片
- ✅ 批次處理
- ✅ 跨平台支援

## 解除安裝

### 移除全域命令

如果之前有設定全域命令，可以移除：
```bash
npm uninstall -g epub-chinese-converter
```

### 清理專案檔案

```bash
# 刪除建置檔案
npm run clean

# 刪除相依套件
rm -rf node_modules package-lock.json
```

完全移除後，可以直接刪除整個專案資料夾。

## 系統需求

- Node.js 18.0+
- Windows 10+、macOS 10.15+、Linux

## 授權

本專案採用 **GPL-3.0** 授權，並附加以下條款：

### 使用條件

- ✅ **自由使用**：個人和非營利組織可自由使用
- ✅ **修改分發**：可以修改和分發，但必須保持開源
- ✅ **保留署名**：必須保留原作者資訊
- ❌ **商業使用**：商業用途需要額外授權

### 修改通知

如果你修改了這個專案，建議：
1. 在 GitHub 上 Fork 原專案
2. 提交 Pull Request 分享你的改進
3. 或至少通知原作者你的修改

這有助於維護社群並讓改進惠及所有人。

### 商業授權

如需商業使用，請通過 [GitHub Issues](https://github.com/WuFengChiang/EPUB2TC/issues) 聯繫我們。

---

**Copyright © 2024 EPUB Chinese Converter Team. All rights reserved.**