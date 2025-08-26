# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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