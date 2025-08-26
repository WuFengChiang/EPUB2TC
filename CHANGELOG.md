# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.2] - 2025-01-25

### Fixed
- **重要修復**: 修復二進位檔案（圖片、音訊、影片等）被損壞的問題
- 修復EPUB解析過程中錯誤地將二進位檔案當作文字處理的問題
- 確保所有圖片檔案在轉換後保持完整性和正確的檔案格式

### Added
- 新增 `getFileBufferFromZip` 方法，正確處理二進位檔案
- 新增二進位檔案類型檢測，根據副檔名自動選擇正確的讀取方式
- 新增二進位檔案完整性測試套件

### Improved
- 改善檔案處理邏輯，區分文字檔案和二進位檔案
- 增強檔案類型識別，支援更多二進位檔案格式

## [1.0.1] - 2025-01-25

### Fixed
- 修復轉換後封面圖和其他圖片檔案遺失的問題
- 改善檔案路徑匹配邏輯，支援更複雜的EPUB結構
- 增強EPUB重建過程中的檔案完整性檢查

### Added
- 新增EPUB檔案完整性驗證腳本 (`scripts/verify-epub.js`)
- 增強的檔案處理日誌，更好地追蹤圖片檔案處理狀態
- 改善的封面圖識別邏輯

### Improved
- 優化檔案重建順序，優先處理封面圖等重要檔案
- 增強錯誤報告，提供更詳細的檔案處理資訊

## [1.0.0] - 2025-01-25

### Added
- Initial release of EPUB Chinese Converter
- CLI interface for converting Simplified Chinese EPUB files to Traditional Chinese
- Batch processing support for multiple files and directories
- Progress display with real-time statistics
- Comprehensive error handling and recovery mechanisms
- EPUB structure and metadata preservation
- OpenCC-based high-quality Chinese character conversion
- Detailed logging and verbose mode
- Complete test suite with unit and integration tests
- TypeScript support with strict type checking
- Cross-platform compatibility (Windows, macOS, Linux)

### Features
- **Core Conversion**: Accurate Simplified to Traditional Chinese conversion using OpenCC
- **EPUB Processing**: Complete EPUB file parsing, processing, and rebuilding
- **Batch Operations**: Support for processing multiple files and entire directories
- **CLI Interface**: User-friendly command-line interface with comprehensive options
- **Progress Tracking**: Real-time progress bars and conversion statistics
- **Error Handling**: Robust error handling with detailed error messages and recovery
- **Validation**: EPUB file format validation and integrity checking
- **Logging**: Structured logging with configurable verbosity levels

### Technical
- Built with TypeScript 5.x for type safety
- Node.js 18+ runtime support
- Modern ES2022 target compilation
- esbuild for fast bundling and optimization
- Jest testing framework with comprehensive coverage
- ESLint and Prettier for code quality
- Husky and lint-staged for pre-commit hooks
- GitHub Actions CI/CD pipeline
- NPM package with global installation support

## [1.0.0] - 2024-01-XX

### Added
- Initial stable release
- All core features implemented and tested
- Complete documentation and examples
- Production-ready build and deployment configuration

---

## Release Notes Template

When creating a new release, use this template:

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added
- New features

### Changed
- Changes in existing functionality

### Deprecated
- Soon-to-be removed features

### Removed
- Now removed features

### Fixed
- Bug fixes

### Security
- Security improvements
```

## Version History

- **v1.0.0**: Initial stable release with all core features
- **v0.9.x**: Beta releases with feature development
- **v0.1.x**: Alpha releases with basic functionality