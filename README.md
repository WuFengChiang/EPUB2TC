# EPUB 簡繁轉換工具

一個簡單易用的命令列工具，可以將簡體中文的 EPUB 電子書轉換為繁體中文版本。

## 🚀 快速開始

### 第一步：安裝 Node.js

這個工具需要 Node.js 才能運行。Node.js 是一個讓電腦能執行 JavaScript 程式的環境，安裝後會自動包含 npm（套件管理工具）。

#### Windows 用戶：
1. 前往 [Node.js 官網](https://nodejs.org/)
2. 下載 **LTS 版本**（推薦版本）
3. 執行下載的 `.msi` 檔案
4. 按照安裝精靈的指示完成安裝
5. 重新啟動電腦

#### macOS 用戶：
1. 前往 [Node.js 官網](https://nodejs.org/)
2. 下載 **LTS 版本**（推薦版本）
3. 執行下載的 `.pkg` 檔案
4. 按照安裝精靈的指示完成安裝

#### Linux 用戶：
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# 或使用套件管理器
sudo apt update
sudo apt install nodejs npm
```

### 第二步：確認安裝成功

開啟命令列工具並輸入：

**Windows：** 開啟「命令提示字元」或「PowerShell」
**macOS：** 開啟「終端機」
**Linux：** 開啟「終端機」

```bash
node --version
npm --version
```

如果看到版本號（如 `v18.17.0` 和 `9.6.7`），表示安裝成功！

### 第三步：安裝 EPUB 轉換工具

```bash
npm install -g epub-chinese-converter
```

> **什麼是 npm？** npm 是 Node.js 的套件管理工具，就像手機的應用程式商店一樣，可以安裝各種工具和程式。

### 基本使用

```bash
# 轉換單個檔案
epub-convert 我的簡體書.epub

# 指定輸出檔名
epub-convert 我的簡體書.epub -o 我的繁體書.epub

# 批次轉換整個資料夾
epub-convert ./我的書籍資料夾/ --batch
```

就這麼簡單！

## 📖 詳細說明

### 這個工具做什麼？

- 將簡體中文 EPUB 電子書轉換為繁體中文
- 保持原有的格式、圖片、目錄結構
- 支援批次處理多個檔案

### 支援的檔案格式

- 輸入：`.epub` 檔案
- 輸出：`.epub` 檔案

### 常用命令

```bash
# 轉換單個檔案（會自動加上 _tc 後綴）
epub-convert book.epub

# 轉換並指定輸出檔名
epub-convert book.epub -o book_traditional.epub

# 批次轉換資料夾中的所有 EPUB 檔案
epub-convert ./books/ --batch

# 批次轉換並指定輸出資料夾
epub-convert ./books/ -o ./converted/ --batch

# 覆蓋已存在的檔案
epub-convert book.epub --overwrite

# 查看詳細轉換過程
epub-convert book.epub --verbose
```

## 🔧 系統需求

- **Node.js**: 18.0 或更新版本（安裝後會自動包含 npm）
- **作業系統**: Windows 10/11、macOS 10.15+、Linux
- **磁碟空間**: 約 100MB

### 如何開啟命令列工具？

**Windows：**
- 按 `Win + R`，輸入 `cmd`，按 Enter
- 或搜尋「命令提示字元」或「PowerShell」

**macOS：**
- 按 `Cmd + 空白鍵`，輸入「終端機」或「Terminal」
- 或在「應用程式」→「工具程式」中找到「終端機」

**Linux：**
- 按 `Ctrl + Alt + T`
- 或在應用程式選單中找到「終端機」或「Terminal」

## ❓ 常見問題

### 沒有安裝過 Node.js？

如果你從未安裝過 Node.js，請回到「第一步：安裝 Node.js」完成安裝。

### 安裝後找不到 `epub-convert` 命令？

**Windows 用戶：**
1. 重新開啟命令提示字元（cmd）或 PowerShell
2. 確認安裝：`npm list -g epub-chinese-converter`
3. 如果還是找不到，嘗試重新啟動電腦

**macOS/Linux 用戶：**
1. 重新開啟終端機
2. 或執行：`source ~/.bashrc`
3. 確認安裝：`npm list -g epub-chinese-converter`

### 安裝時出現錯誤？

**常見錯誤解決方法：**

1. **權限錯誤（Windows）：**
   - 以系統管理員身分執行命令提示字元
   - 右鍵點擊「命令提示字元」→「以系統管理員身分執行」

2. **權限錯誤（macOS/Linux）：**
   ```bash
   sudo npm install -g epub-chinese-converter
   ```

3. **網路連線問題：**
   - 確認網路連線正常
   - 嘗試使用手機熱點

### 轉換後的檔案無法開啟？

- 確認原始檔案是有效的 EPUB 格式
- 確認檔案沒有 DRM 保護
- 嘗試用不同的電子書閱讀器開啟

### Windows 用戶遇到權限問題？

如果出現權限錯誤，嘗試：
1. 以**系統管理員身分**執行命令提示字元
2. 或將檔案放在使用者資料夾中（如 `C:\Users\你的用戶名\Documents\`）

### 想要更多功能？

查看 [NOTE.md](NOTE.md) 了解所有進階功能和詳細說明。

## 📝 使用範例

### 範例 1：轉換單本書

**Windows：**
```cmd
epub-convert "三體.epub"
# 輸出：三體_tc.epub
```

**macOS/Linux：**
```bash
epub-convert "三體.epub"
# 輸出：三體_tc.epub
```

### 範例 2：批次轉換

**Windows：**
```cmd
epub-convert .\我的書庫\ --batch
# 或
epub-convert ./我的書庫/ --batch
```

**macOS/Linux：**
```bash
epub-convert ./我的書庫/ --batch
```

### 範例 3：指定輸出位置

**Windows：**
```cmd
epub-convert .\簡體書\ -o .\繁體書\ --batch
# 或
epub-convert ./簡體書/ -o ./繁體書/ --batch
```

**macOS/Linux：**
```bash
epub-convert ./簡體書/ -o ./繁體書/ --batch
```

## 🆘 需要幫助？

- 查看完整文件：[NOTE.md](NOTE.md)
- 回報問題：[GitHub Issues](https://github.com/your-org/epub-chinese-converter/issues)
- 查看所有選項：`epub-convert --help`

---

**提示**：第一次使用建議先用一本不重要的書測試，確認轉換效果符合預期。