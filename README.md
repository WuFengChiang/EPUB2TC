# EPUB 簡繁轉換工具

一個簡單易用的命令列工具，可以將簡體中文的 EPUB 電子書轉換為繁體中文版本。

> **⚡ 快速開始：** 如果你遇到安裝問題，直接跳到 [🚨 遇到安裝問題？立即解決！](#-遇到安裝問題立即解決) 章節

## 🚀 最簡單的使用方法

### 方法 1：使用 npx（推薦，零安裝）

如果你只是想快速轉換 EPUB 檔案，直接使用以下命令：

```bash
# 確保已安裝 Node.js，然後直接執行：
npx epub-chinese-converter 你的書.epub

# 批次轉換資料夾：
npx epub-chinese-converter ./書籍資料夾/ --batch

# 指定輸出檔名：
npx epub-chinese-converter 你的書.epub -o 轉換後的書.epub
```

**✨ 這個方法的優點：**
- 🚫 不需要全域安裝
- 🔒 避免所有權限問題
- 🆕 總是使用最新版本
- 🛡️ 安全可靠

### 方法 2：一鍵安裝腳本（推薦給遇到問題的用戶）

```bash
# 下載並執行安裝腳本（會自動修復所有常見問題）
curl -L https://raw.githubusercontent.com/wuufone/epub-chinese-converter/main/install.sh | bash
```

### 方法 3：手動下載執行檔

```bash
# 下載最新版本
curl -L https://github.com/wuufone/epub-chinese-converter/releases/latest/download/epub-convert -o epub-convert
chmod +x epub-convert

# 使用
./epub-convert 你的書.epub
```

## 🚨 遇到安裝問題？立即解決！

**看到 `No such file or directory` 或 `command not found` 錯誤？**

### 🎯 最快解決方案

**選項 1：使用一鍵安裝腳本（推薦）**
```bash
curl -L https://raw.githubusercontent.com/wuufone/epub-chinese-converter/main/install.sh | bash
```

**選項 2：直接使用 npx（無需安裝）**
```bash
npx epub-chinese-converter 你的書.epub
```

### 🔧 手動修復步驟

**macOS/Linux 用戶：**
```bash
# 1. 修復 npm 權限問題
sudo chown -R $(whoami) ~/.npm

# 2. 清理快取
npm cache clean --force

# 3. 設定正確的 npm 路徑
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# 4. 更新 PATH（根據你的 shell 選擇）
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.zshrc    # 如果使用 zsh
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc   # 如果使用 bash

# 5. 重新載入設定
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null

# 6. 重新安裝
npm install -g epub-chinese-converter

# 7. 重新開啟終端機並測試
epub-convert --version
```

**Windows 用戶：**
```cmd
# 以系統管理員身分執行命令提示字元，然後：
npm cache clean --force
npm install -g epub-chinese-converter
epub-convert --version
```

### 診斷工具

如果你想檢查安裝狀態，可以下載並執行我們的診斷腳本：

```bash
# 下載診斷腳本
curl -L https://raw.githubusercontent.com/wuufone/epub-chinese-converter/main/test-installation.sh -o test-installation.sh
chmod +x test-installation.sh
./test-installation.sh
```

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

**⚠️ 重要：macOS/Linux 用戶請先修復 npm 權限問題！**

#### macOS/Linux 用戶：修復 npm 權限（必須執行）

```bash
# 1. 修復 npm 快取權限
sudo chown -R $(whoami) ~/.npm

# 2. 設定 npm 使用用戶目錄（避免需要 sudo）
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# 3. 將 npm 全域路徑加入 PATH
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.zshrc
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc

# 4. 重新載入設定
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null || true
```

#### 所有用戶：安裝轉換工具

**方法 1：使用 npx（推薦，無需全域安裝）**
```bash
# 直接使用，無需安裝
npx epub-chinese-converter --version
```

**方法 2：全域安裝**

**Windows 用戶：**
```cmd
npm install -g epub-chinese-converter
```

**macOS/Linux 用戶（執行完上述權限修復後）：**
```bash
npm install -g epub-chinese-converter
```

> **什麼是 npm？** npm 是 Node.js 的套件管理工具，就像手機的應用程式商店一樣，可以安裝各種工具和程式。

### 第四步：驗證安裝

**重新開啟終端機**，然後測試：

**方法 1：使用 npx（推薦，一定可以用）**
```bash
npx epub-chinese-converter --version
npx epub-chinese-converter --help
```

**方法 2：如果選擇了全域安裝**
```bash
epub-convert --version
epub-convert --help
```

**⚠️ 如果全域安裝的命令無法使用，請直接使用 npx 方法，這是最可靠的方式！**

### 基本使用

**推薦使用 npx 方法（最可靠）：**

```bash
# 轉換單個檔案（檔案名稱會自動轉換為繁體中文）
npx epub-chinese-converter 我的简体书.epub
# 輸出：我的簡體書_tc.epub

# 指定輸出檔名
npx epub-chinese-converter 我的简体书.epub -o 我的繁體書.epub

# 批次轉換整個資料夾
npx epub-chinese-converter ./我的書籍資料夾/ --batch
```

**如果全域安裝成功，也可以使用短命令：**

```bash
# 轉換單個檔案（檔案名稱會自動轉換為繁體中文）
epub-convert 我的简体书.epub
# 輸出：我的簡體書_tc.epub

# 指定輸出檔名
epub-convert 我的简体书.epub -o 我的繁體書.epub

# 批次轉換整個資料夾
epub-convert ./我的書籍資料夾/ --batch
```

就這麼簡單！

## 📖 詳細說明

### 這個工具做什麼？

- 將簡體中文 EPUB 電子書轉換為繁體中文
- **自動將輸出檔案名稱轉換為繁體中文**
- 保持原有的格式、圖片、目錄結構
- 支援批次處理多個檔案

### 支援的檔案格式

- 輸入：`.epub` 檔案
- 輸出：`.epub` 檔案

### 常用命令

**使用 npx（推薦）：**

```bash
# 轉換單個檔案（檔案名稱會自動轉換為繁體中文並加上 _tc 後綴）
npx epub-chinese-converter 三体.epub
# 輸出：三體_tc.epub

# 轉換並指定輸出檔名
npx epub-chinese-converter 三体.epub -o 三體.epub

# 批次轉換資料夾中的所有 EPUB 檔案
npx epub-chinese-converter ./books/ --batch

# 批次轉換並指定輸出資料夾
npx epub-chinese-converter ./books/ -o ./converted/ --batch

# 覆蓋已存在的檔案
npx epub-chinese-converter 三体.epub --overwrite

# 查看詳細轉換過程
npx epub-chinese-converter 三体.epub --verbose
```

**如果全域安裝成功，可以使用短命令：**

```bash
# 轉換單個檔案（檔案名稱會自動轉換為繁體中文並加上 _tc 後綴）
epub-convert 三体.epub
# 輸出：三體_tc.epub

# 轉換並指定輸出檔名
epub-convert 三体.epub -o 三體.epub

# 批次轉換資料夾中的所有 EPUB 檔案
epub-convert ./books/ --batch

# 批次轉換並指定輸出資料夾
epub-convert ./books/ -o ./converted/ --batch

# 覆蓋已存在的檔案
epub-convert 三体.epub --overwrite

# 查看詳細轉換過程
epub-convert 三体.epub --verbose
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

**最簡單的解決方案：直接使用 npx！**

```bash
# 不需要全域安裝，直接使用
npx epub-chinese-converter 你的書.epub
```

**如果你堅持要使用全域安裝，請按照以下步驟：**

#### 步驟 1：完全清理並重新安裝

**macOS/Linux 用戶：**
```bash
# 1. 移除舊版本
npm uninstall -g epub-chinese-converter 2>/dev/null || true

# 2. 修復 npm 權限
sudo chown -R $(whoami) ~/.npm

# 3. 清理快取
npm cache clean --force

# 4. 設定 npm 使用用戶目錄
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# 5. 更新 PATH
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.zshrc
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null || true

# 6. 重新安裝
npm install -g epub-chinese-converter

# 7. 驗證安裝
epub-convert --version
```

**Windows 用戶：**
```cmd
# 1. 以系統管理員身分開啟命令提示字元
# 2. 移除舊版本
npm uninstall -g epub-chinese-converter

# 3. 清理快取
npm cache clean --force

# 4. 重新安裝
npm install -g epub-chinese-converter

# 5. 驗證安裝
epub-convert --version
```

#### 步驟 2：檢查 npm 全域路徑
```bash
npm config get prefix
```
記住這個路徑，稍後會用到。

#### 步驟 3：檢查 PATH 環境變數

**Windows 用戶：**
1. 按 `Win + R`，輸入 `sysdm.cpl`，按 Enter
2. 點擊「環境變數」
3. 在「系統變數」中找到 `Path`，點擊「編輯」
4. 確認包含 npm 全域路徑（通常是 `C:\Users\你的用戶名\AppData\Roaming\npm`）
5. 如果沒有，點擊「新增」並加入這個路徑
6. 重新啟動命令提示字元

**macOS/Linux 用戶：**
```bash
echo $PATH
```
確認包含 npm 全域路徑（通常是 `/usr/local/bin` 或 `~/.npm-global/bin`）

如果沒有包含，將以下行加入你的 shell 配置檔案（`~/.bashrc`、`~/.zshrc` 或 `~/.profile`）：
```bash
export PATH="$(npm config get prefix)/bin:$PATH"
```
然後執行：
```bash
source ~/.bashrc  # 或 ~/.zshrc
```

#### 步驟 4：使用完整路徑測試
如果上述步驟都無效，嘗試使用完整路徑：
```bash
# Windows
C:\Users\你的用戶名\AppData\Roaming\npm\epub-convert.cmd --help

# macOS/Linux
$(npm config get prefix)/bin/epub-convert --help
```

#### 步驟 2：如果全域安裝仍有問題，使用替代方法

**方法 1：使用 npx（最推薦，一定可以用）**
```bash
npx epub-chinese-converter 你的書.epub -o 輸出.epub
```

**方法 2：本地安裝**
```bash
# 在你的專案資料夾中
npm install epub-chinese-converter
npx epub-chinese-converter 你的書.epub -o 輸出.epub
```

**方法 3：手動下載執行檔**
```bash
# 下載最新版本的執行檔
curl -L https://github.com/wuufone/epub-chinese-converter/releases/latest/download/epub-convert -o epub-convert
chmod +x epub-convert
./epub-convert 你的書.epub
```

### 安裝時出現錯誤？

**常見錯誤解決方法：**

1. **權限錯誤（Windows）：**
   - 以系統管理員身分執行命令提示字元
   - 右鍵點擊「命令提示字元」→「以系統管理員身分執行」
   - 或者設定 npm 使用不同的目錄：
     ```cmd
     mkdir "%USERPROFILE%\npm-global"
     npm config set prefix "%USERPROFILE%\npm-global"
     ```
     然後將 `%USERPROFILE%\npm-global` 加入 PATH 環境變數

2. **權限錯誤（macOS/Linux）：**
   ```bash
   sudo npm install -g epub-chinese-converter
   ```
   或者設定 npm 使用不同的目錄：
   ```bash
   mkdir ~/.npm-global
   npm config set prefix '~/.npm-global'
   export PATH=~/.npm-global/bin:$PATH
   ```

3. **網路連線問題：**
   - 確認網路連線正常
   - 嘗試使用手機熱點
   - 或使用不同的 npm registry：
     ```bash
     npm install -g epub-chinese-converter --registry https://registry.npmjs.org/
     ```

4. **Node.js 版本過舊：**
   - 確認 Node.js 版本至少為 18.0：
     ```bash
     node --version
     ```
   - 如果版本過舊，請更新 Node.js

5. **磁碟空間不足：**
   - 確認有足夠的磁碟空間（至少 100MB）
   - 清理 npm 快取：
     ```bash
     npm cache clean --force
     ```

### 轉換後的檔案無法開啟？

- 確認原始檔案是有效的 EPUB 格式
- 確認檔案沒有 DRM 保護
- 嘗試用不同的電子書閱讀器開啟

### Windows 用戶遇到權限問題？

如果出現權限錯誤，嘗試：
1. 以**系統管理員身分**執行命令提示字元
2. 或將檔案放在使用者資料夾中（如 `C:\Users\你的用戶名\Documents\`）

### 仍然無法解決？

如果上述方法都無效，請嘗試以下診斷步驟：

#### 診斷檢查清單
```bash
# 1. 檢查 Node.js 和 npm 版本
node --version
npm --version

# 2. 檢查 npm 全域安裝路徑
npm config get prefix

# 3. 檢查已安裝的全域套件
npm list -g --depth=0

# 4. 檢查 PATH 環境變數
echo $PATH  # macOS/Linux
echo %PATH%  # Windows

# 5. 嘗試直接執行
which epub-convert  # macOS/Linux
where epub-convert  # Windows
```

#### 完全重新安裝

**macOS/Linux 用戶：**
```bash
# 1. 移除舊版本
npm uninstall -g epub-chinese-converter 2>/dev/null || true

# 2. 修復權限
sudo chown -R $(whoami) ~/.npm

# 3. 清理快取
npm cache clean --force

# 4. 設定正確的 npm 路徑
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'

# 5. 更新 PATH（選擇適合你的 shell）
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.zshrc    # 如果使用 zsh
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc   # 如果使用 bash

# 6. 重新載入設定
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null

# 7. 重新安裝
npm install -g epub-chinese-converter

# 8. 驗證安裝
epub-convert --version
```

**Windows 用戶：**
```cmd
# 以系統管理員身分執行命令提示字元

# 1. 移除舊版本
npm uninstall -g epub-chinese-converter

# 2. 清理快取
npm cache clean --force

# 3. 重新安裝
npm install -g epub-chinese-converter

# 4. 驗證安裝
epub-convert --version
```

**如果以上都失敗，請直接使用 npx：**
```bash
npx epub-chinese-converter 你的書.epub
```

### 想要更多功能？

查看 [NOTE.md](NOTE.md) 了解所有進階功能和詳細說明。

## 📝 使用範例

### 範例 1：轉換單本書

**使用 npx（推薦，所有系統通用）：**
```bash
npx epub-chinese-converter "三体.epub"
# 輸出：三體_tc.epub（檔案名稱自動轉換為繁體中文）
```

**如果全域安裝成功：**

**Windows：**
```cmd
epub-convert "三体.epub"
# 輸出：三體_tc.epub（檔案名稱自動轉換為繁體中文）
```

**macOS/Linux：**
```bash
epub-convert "三体.epub"
# 輸出：三體_tc.epub（檔案名稱自動轉換為繁體中文）
```

### 範例 2：批次轉換

**使用 npx（推薦，所有系統通用）：**
```bash
npx epub-chinese-converter ./我的書庫/ --batch
```

**如果全域安裝成功：**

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

**使用 npx（推薦，所有系統通用）：**
```bash
npx epub-chinese-converter ./簡體書/ -o ./繁體書/ --batch
```

**如果全域安裝成功：**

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

## 🔧 完整故障排除指南

如果你遇到任何問題，請按照以下順序檢查：

1. **[找不到 epub-convert 命令](#安裝後找不到-epub-convert-命令)** - 最常見問題
2. **[安裝時出現錯誤](#安裝時出現錯誤)** - 權限或網路問題
3. **[轉換後檔案無法開啟](#轉換後的檔案無法開啟)** - 檔案格式問題
4. **[Windows 權限問題](#windows-用戶遇到權限問題)** - Windows 特有問題
5. **[完全重新安裝](#仍然無法解決)** - 最後手段

## 🆘 需要幫助？

- 查看完整文件：[NOTE.md](NOTE.md)
- 回報問題：[GitHub Issues](https://github.com/wuufone/epub-chinese-converter/issues)
- 查看所有選項：`epub-convert --help`

## 📞 聯絡支援

如果按照上述步驟仍無法解決問題，請在 GitHub Issues 中提供以下資訊：

```bash
# 請執行以下命令並貼上結果
node --version
npm --version
npm config get prefix
npm list -g epub-chinese-converter
echo $PATH  # macOS/Linux
echo %PATH%  # Windows
```

---

**提示**：第一次使用建議先用一本不重要的書測試，確認轉換效果符合預期。