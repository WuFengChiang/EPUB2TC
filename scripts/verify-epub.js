#!/usr/bin/env node

/**
 * EPUB檔案完整性驗證腳本
 * 用於檢查轉換後的EPUB檔案是否保留了所有重要內容
 */

const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

async function verifyEPUB(filePath) {
  try {
    console.log(`正在驗證EPUB檔案: ${filePath}`);
    
    // 讀取檔案
    const fileBuffer = fs.readFileSync(filePath);
    const zip = await JSZip.loadAsync(fileBuffer);
    
    // 基本檔案檢查
    const files = Object.keys(zip.files);
    console.log(`📁 總檔案數: ${files.length}`);
    
    // 檢查必要檔案
    const requiredFiles = ['mimetype', 'META-INF/container.xml'];
    const missingRequired = requiredFiles.filter(file => !zip.file(file));
    
    if (missingRequired.length > 0) {
      console.log(`❌ 缺少必要檔案: ${missingRequired.join(', ')}`);
      return false;
    } else {
      console.log(`✅ 必要檔案完整`);
    }
    
    // 檢查圖片檔案
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'];
    const imageFiles = files.filter(fileName => {
      const ext = path.extname(fileName).toLowerCase();
      return imageExtensions.includes(ext);
    });
    
    console.log(`🖼️  圖片檔案數: ${imageFiles.length}`);
    if (imageFiles.length > 0) {
      console.log(`   圖片檔案: ${imageFiles.join(', ')}`);
      
      // 檢查封面圖
      const coverImages = imageFiles.filter(fileName => {
        const baseName = path.basename(fileName, path.extname(fileName)).toLowerCase();
        return baseName.includes('cover') || baseName.includes('封面');
      });
      
      if (coverImages.length > 0) {
        console.log(`📖 封面圖: ${coverImages.join(', ')}`);
      }
    }
    
    // 檢查HTML/XHTML檔案
    const contentExtensions = ['.html', '.xhtml'];
    const contentFiles = files.filter(fileName => {
      const ext = path.extname(fileName).toLowerCase();
      return contentExtensions.includes(ext);
    });
    
    console.log(`📄 內容檔案數: ${contentFiles.length}`);
    
    // 檢查CSS檔案
    const cssFiles = files.filter(fileName => fileName.endsWith('.css'));
    console.log(`🎨 樣式檔案數: ${cssFiles.length}`);
    
    // 檢查OPF檔案
    const opfFiles = files.filter(fileName => fileName.endsWith('.opf'));
    if (opfFiles.length > 0) {
      console.log(`📋 OPF檔案: ${opfFiles.join(', ')}`);
    }
    
    // 檢查NCX檔案
    const ncxFiles = files.filter(fileName => fileName.endsWith('.ncx'));
    if (ncxFiles.length > 0) {
      console.log(`🗂️  NCX檔案: ${ncxFiles.join(', ')}`);
    }
    
    // 檔案大小統計
    const totalSize = Object.values(zip.files).reduce((sum, file) => {
      return sum + (file._data ? file._data.uncompressedSize || 0 : 0);
    }, 0);
    
    console.log(`📊 檔案大小: ${(fs.statSync(filePath).size / 1024 / 1024).toFixed(2)}MB`);
    console.log(`📊 解壓後大小: ${(totalSize / 1024 / 1024).toFixed(2)}MB`);
    
    console.log(`✅ EPUB檔案驗證完成`);
    return true;
    
  } catch (error) {
    console.error(`❌ 驗證失敗: ${error.message}`);
    return false;
  }
}

async function compareEPUBs(originalPath, convertedPath) {
  console.log(`\n=== 比較EPUB檔案 ===`);
  console.log(`原始檔案: ${originalPath}`);
  console.log(`轉換檔案: ${convertedPath}`);
  
  try {
    const [originalBuffer, convertedBuffer] = await Promise.all([
      fs.readFileSync(originalPath),
      fs.readFileSync(convertedPath)
    ]);
    
    const [originalZip, convertedZip] = await Promise.all([
      JSZip.loadAsync(originalBuffer),
      JSZip.loadAsync(convertedBuffer)
    ]);
    
    const originalFiles = Object.keys(originalZip.files);
    const convertedFiles = Object.keys(convertedZip.files);
    
    console.log(`\n📁 檔案數量比較:`);
    console.log(`   原始: ${originalFiles.length} 個檔案`);
    console.log(`   轉換: ${convertedFiles.length} 個檔案`);
    
    // 檢查遺失的檔案
    const missingFiles = originalFiles.filter(file => !convertedFiles.includes(file));
    if (missingFiles.length > 0) {
      console.log(`\n⚠️  遺失的檔案 (${missingFiles.length} 個):`);
      missingFiles.forEach(file => console.log(`   - ${file}`));
    }
    
    // 檢查新增的檔案
    const newFiles = convertedFiles.filter(file => !originalFiles.includes(file));
    if (newFiles.length > 0) {
      console.log(`\n➕ 新增的檔案 (${newFiles.length} 個):`);
      newFiles.forEach(file => console.log(`   + ${file}`));
    }
    
    // 檢查圖片檔案保留情況
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'];
    const originalImages = originalFiles.filter(fileName => {
      const ext = path.extname(fileName).toLowerCase();
      return imageExtensions.includes(ext);
    });
    
    const convertedImages = convertedFiles.filter(fileName => {
      const ext = path.extname(fileName).toLowerCase();
      return imageExtensions.includes(ext);
    });
    
    console.log(`\n🖼️  圖片檔案比較:`);
    console.log(`   原始: ${originalImages.length} 個圖片`);
    console.log(`   轉換: ${convertedImages.length} 個圖片`);
    
    const missingImages = originalImages.filter(img => !convertedImages.includes(img));
    if (missingImages.length > 0) {
      console.log(`   ❌ 遺失圖片: ${missingImages.join(', ')}`);
    } else if (originalImages.length > 0) {
      console.log(`   ✅ 所有圖片都已保留`);
    }
    
    console.log(`\n✅ 比較完成`);
    
  } catch (error) {
    console.error(`❌ 比較失敗: ${error.message}`);
  }
}

// 主程式
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log(`使用方法:`);
    console.log(`  node verify-epub.js <epub檔案路徑>                    # 驗證單個檔案`);
    console.log(`  node verify-epub.js <原始檔案> <轉換檔案>              # 比較兩個檔案`);
    process.exit(1);
  }
  
  if (args.length === 1) {
    // 驗證單個檔案
    const filePath = args[0];
    if (!fs.existsSync(filePath)) {
      console.error(`❌ 檔案不存在: ${filePath}`);
      process.exit(1);
    }
    
    const success = await verifyEPUB(filePath);
    process.exit(success ? 0 : 1);
    
  } else if (args.length === 2) {
    // 比較兩個檔案
    const [originalPath, convertedPath] = args;
    
    if (!fs.existsSync(originalPath)) {
      console.error(`❌ 原始檔案不存在: ${originalPath}`);
      process.exit(1);
    }
    
    if (!fs.existsSync(convertedPath)) {
      console.error(`❌ 轉換檔案不存在: ${convertedPath}`);
      process.exit(1);
    }
    
    console.log(`=== 驗證原始檔案 ===`);
    await verifyEPUB(originalPath);
    
    console.log(`\n=== 驗證轉換檔案 ===`);
    await verifyEPUB(convertedPath);
    
    await compareEPUBs(originalPath, convertedPath);
    
  } else {
    console.error(`❌ 參數錯誤，請提供1個或2個檔案路徑`);
    process.exit(1);
  }
}

main().catch(error => {
  console.error(`❌ 執行錯誤: ${error.message}`);
  process.exit(1);
});