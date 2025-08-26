# Development Guide

This guide covers the development setup and workflow for the EPUB Chinese Converter project.

## Getting Started

### Prerequisites

- **Node.js 18.0.0+** (LTS recommended)
- **npm 9.0.0+** or **yarn 1.22.0+**
- **Git 2.30.0+**

### Initial Setup

1. **Clone the repository**:
```bash
git clone https://github.com/your-org/epub-chinese-converter.git
cd epub-chinese-converter
```

2. **Install dependencies**:
```bash
npm install
```

3. **Verify setup**:
```bash
npm run typecheck
npm test
npm run build
```

## Project Structure

```
epub-chinese-converter/
├── src/                    # Source code
│   ├── cli/               # CLI interface
│   │   ├── index.ts       # CLI entry point
│   │   └── commands.ts    # Command definitions
│   ├── core/              # Core processing logic
│   │   ├── converter.ts   # Chinese conversion
│   │   ├── epub-processor.ts # EPUB processing
│   │   ├── validator.ts   # File validation
│   │   └── batch-processor.ts # Batch processing
│   ├── models/            # Type definitions
│   │   ├── epub.ts        # EPUB types
│   │   ├── conversion.ts  # Conversion types
│   │   └── cli-options.ts # CLI option types
│   ├── utils/             # Utility functions
│   │   ├── file-utils.ts  # File operations
│   │   ├── progress.ts    # Progress display
│   │   ├── logger.ts      # Logging utilities
│   │   └── errors.ts      # Error handling
│   └── types/             # Global type definitions
│       └── index.ts
├── tests/                 # Test files
│   ├── core/              # Core logic tests
│   ├── utils/             # Utility tests
│   ├── fixtures/          # Test data
│   └── setup.ts           # Test setup
├── docs/                  # Documentation
├── scripts/               # Build and deployment scripts
├── .github/               # GitHub workflows
└── dist/                  # Built output (generated)
```

## Development Workflow

### Available Scripts

```bash
# Development
npm run dev                # Run in development mode
npm run build:dev          # Development build with source maps
npm run typecheck          # Type checking only

# Building
npm run build              # Production build
npm run clean              # Clean build artifacts

# Testing
npm test                   # Run all tests
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Run tests with coverage report
npm run test:ci            # Run tests in CI mode

# Code Quality
npm run lint               # Run ESLint
npm run lint:fix           # Fix ESLint issues
npm run format             # Format code with Prettier
npm run format:check       # Check code formatting

# Release Management
npm run version:patch      # Bump patch version
npm run version:minor      # Bump minor version
npm run version:major      # Bump major version
npm run release:check      # Pre-release checks
npm run release:publish    # Publish release
```

### Development Process

1. **Create a feature branch**:
```bash
git checkout -b feature/your-feature-name
```

2. **Make your changes** following the coding standards

3. **Run tests and checks**:
```bash
npm run typecheck
npm run lint
npm run format:check
npm test
```

4. **Build and test locally**:
```bash
npm run build
chmod +x dist/cli/index.js
./dist/cli/index.js --help

# 或測試全域安裝
npm pack
npm install -g ./epub-chinese-converter-*.tgz
epub-convert --help
```

5. **Commit your changes**:
```bash
git add .
git commit -m "feat: add your feature description"
```

6. **Push and create PR**:
```bash
git push origin feature/your-feature-name
```

## Coding Standards

### TypeScript Guidelines

- Use strict TypeScript configuration
- Prefer explicit types over `any`
- Use interfaces for object shapes
- Use enums for constants
- Document complex types with JSDoc

Example:
```typescript
/**
 * Represents the result of an EPUB conversion operation
 */
interface ConversionResult {
  success: boolean;
  inputPath: string;
  outputPath: string;
  stats: ConversionStats;
  errors: ConversionError[];
  warnings: string[];
}
```

### Code Style

- Use Prettier for formatting (configured in `.prettierrc`)
- Use ESLint for linting (configured in `.eslintrc.js`)
- Follow conventional commit messages
- Use meaningful variable and function names
- Keep functions small and focused

### Error Handling

- Use custom error classes for different error types
- Provide meaningful error messages
- Include context information in errors
- Handle errors gracefully in CLI

Example:
```typescript
class ValidationError extends EPUBConverterError {
  readonly type = 'VALIDATION';
  
  constructor(message: string, public readonly filePath: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
```

## Testing Strategy

### Test Structure

- **Unit Tests**: Test individual functions and classes
- **Integration Tests**: Test component interactions
- **End-to-End Tests**: Test complete workflows
- **CLI Tests**: Test command-line interface

### Writing Tests

Use Jest with TypeScript:

```typescript
describe('ChineseConverter', () => {
  let converter: ChineseConverter;

  beforeEach(() => {
    converter = new ChineseConverter();
  });

  it('should convert simplified to traditional Chinese', async () => {
    const input = '简体中文';
    const result = await converter.convertText(input);
    expect(result).toBe('簡體中文');
  });
});
```

### Test Data

- Use fixtures for test EPUB files
- Create minimal test cases
- Test edge cases and error conditions
- Mock external dependencies

## Debugging

### VS Code Configuration

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug CLI",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/src/cli/index.ts",
      "args": ["sample.epub", "-o", "output.epub", "--verbose"],
      "runtimeArgs": ["-r", "ts-node/register"],
      "env": {
        "NODE_ENV": "development"
      },
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### Logging

Use the built-in logger for debugging:

```typescript
import { logger } from '../utils/logger';

logger.debug('Processing file', { filePath });
logger.info('Conversion completed', { stats });
logger.error('Conversion failed', { error: error.message });
```

## Performance Considerations

### Memory Management

- Stream large files when possible
- Clean up resources properly
- Monitor memory usage in tests
- Use appropriate data structures

### Processing Optimization

- Use async/await for I/O operations
- Implement progress reporting
- Consider parallel processing for batch operations
- Cache expensive computations

## Contributing Guidelines

### Pull Request Process

1. **Fork** the repository
2. **Create** a feature branch
3. **Make** your changes
4. **Add** tests for new functionality
5. **Update** documentation if needed
6. **Ensure** all checks pass
7. **Submit** a pull request

### Code Review Checklist

- [ ] Code follows project standards
- [ ] Tests are included and passing
- [ ] Documentation is updated
- [ ] No breaking changes (or properly documented)
- [ ] Performance impact is considered
- [ ] Security implications are reviewed

### Commit Message Format

Follow conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Test changes
- `chore`: Build/tooling changes

## Troubleshooting

### Common Issues

1. **TypeScript Errors**:
   - Check `tsconfig.json` configuration
   - Verify type definitions are installed
   - Use `npm run typecheck` for detailed errors

2. **Build Failures**:
   - Clear `dist/` directory
   - Reinstall dependencies
   - Check Node.js version compatibility

3. **Test Failures**:
   - Run tests individually to isolate issues
   - Check test data and fixtures
   - Verify mock configurations

4. **Linting Issues**:
   - Use `npm run lint:fix` for auto-fixes
   - Check ESLint configuration
   - Verify Prettier integration

### Getting Help

- Check existing GitHub issues
- Create a new issue with detailed information
- Join project discussions
- Contact maintainers for urgent issues

## Release Process

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed release instructions.

### Version Management

- Use semantic versioning (semver)
- Update CHANGELOG.md for each release
- Tag releases in git
- Publish to npm registry

### Quality Gates

Before releasing:
- All tests must pass
- Code coverage meets requirements
- No linting errors
- Documentation is up to date
- Security audit passes