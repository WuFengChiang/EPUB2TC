#!/usr/bin/env node

/**
 * 調試封面圖問題的腳本
 */

const fs = require('fs');
const JSZip = require('jszip');
const cheerio = require('cheerio');

async function debugCoverIssue() {
    console.log('=== 調試封面圖處理問題 ===\n');

    try {
        // 讀取原始EPUB檔案
        const buffer = fs.readFileSync('book.epub');
        const zip = await JSZip.loadAsync(buffer);

        // 1. 檢查檔案列表
        console.log('1. 檔案列表中的圖片檔案:');
        const files = Object.keys(zip.files);
        const imageFiles = files.filter(file => {
            const ext = file.split('.').pop().toLowerCase();
            return ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext);
        });
        imageFiles.forEach(file => console.log(`   ${file}`));
        console.log();

        // 2. 解析OPF檔案
        const opfContent = await zip.file('content.opf').async('text');
        const $ = cheerio.load(opfContent, { xmlMode: true });

        console.log('2. Manifest中的圖片項目:');
        const manifest = [];
        $('manifest item').each((_, element) => {
            const $item = $(element);
            const item = {
                id: $item.attr('id') || '',
                href: $item.attr('href') || '',
                mediaType: $item.attr('media-type') || '',
            };
            manifest.push(item);

            if (item.mediaType.startsWith('image/')) {
                console.log(`   ID: ${item.id}, href: ${item.href}, type: ${item.mediaType}`);
            }
        });
        console.log();

        // 3. 測試檔案匹配邏輯
        console.log('3. 檔案匹配測試:');

        function findManifestItem(filePath, manifest) {
            // 1. 直接匹配
            let manifestItem = manifest.find(item => item.href === filePath);
            if (manifestItem) return { method: '直接匹配', item: manifestItem };

            // 2. 處理相對路徑 - 移除目錄前綴
            const normalizedFilePath = filePath.replace(/^[^/]+\//, '');
            manifestItem = manifest.find(item => item.href === normalizedFilePath);
            if (manifestItem) return { method: '移除目錄前綴', item: manifestItem };

            // 3. 處理manifest中的相對路徑
            manifestItem = manifest.find(item => {
                const normalizedHref = item.href.replace(/^[^/]+\//, '');
                return normalizedHref === filePath || normalizedHref === normalizedFilePath;
            });
            if (manifestItem) return { method: 'manifest相對路徑', item: manifestItem };

            // 4. 檔案名匹配
            const fileName = filePath.split('/').pop();
            if (fileName) {
                manifestItem = manifest.find(item => {
                    const hrefFileName = item.href.split('/').pop();
                    return hrefFileName === fileName;
                });
                if (manifestItem) return { method: '檔案名匹配', item: manifestItem };
            }

            // 5. 更寬鬆的路徑匹配
            manifestItem = manifest.find(item => {
                const itemPath = item.href.toLowerCase();
                const searchPath = filePath.toLowerCase();

                const itemFileName = itemPath.split('/').pop();
                const searchFileName = searchPath.split('/').pop();

                return itemFileName === searchFileName;
            });
            if (manifestItem) return { method: '寬鬆匹配', item: manifestItem };

            return null;
        }

        function isTextContent(mediaType) {
            const textTypes = [
                'application/xhtml+xml',
                'text/html',
                'text/css',
                'text/plain',
                'application/x-dtbncx+xml',
            ];
            return textTypes.includes(mediaType);
        }

        // 測試每個圖片檔案
        for (const filePath of imageFiles) {
            console.log(`   檔案: ${filePath}`);
            const matchResult = findManifestItem(filePath, manifest);

            if (matchResult) {
                console.log(`     ✓ 找到manifest項目 (${matchResult.method})`);
                console.log(`       ID: ${matchResult.item.id}`);
                console.log(`       href: ${matchResult.item.href}`);
                console.log(`       媒體類型: ${matchResult.item.mediaType}`);
                console.log(`       是否為文字內容: ${isTextContent(matchResult.item.mediaType)}`);
            } else {
                console.log(`     ✗ 未找到manifest項目`);
            }
            console.log();
        }

        // 4. 檢查實際檔案內容
        console.log('4. 檔案內容檢查:');
        for (const filePath of imageFiles) {
            const file = zip.file(filePath);
            if (file) {
                const buffer = await file.async('nodebuffer');
                console.log(`   ${filePath}: ${buffer.length} 位元組`);

                // 檢查檔案頭
                const header = buffer.slice(0, 4);
                console.log(`     檔案頭: ${Array.from(header).map(b => b.toString(16).padStart(2, '0')).join(' ')}`);

                // 檢查是否為有效的JPEG
                if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
                    console.log(`     ✓ 有效的JPEG檔案`);
                } else {
                    console.log(`     ✗ 不是有效的JPEG檔案`);
                }
            }
            console.log();
        }

    } catch (error) {
        console.error('調試過程中發生錯誤:', error);
    }
}

debugCoverIssue();