# Deployment Guide

This document describes the deployment process for the EPUB Chinese Converter.

## Prerequisites

Before deploying, ensure you have:

1. **Node.js 18+** installed
2. **npm** account with publishing permissions
3. **Git** configured with your credentials
4. **GitHub** repository set up with appropriate secrets

## Environment Setup

### NPM Configuration

1. Login to npm:
```bash
npm login
```

2. Verify your login:
```bash
npm whoami
```

### GitHub Secrets

Configure the following secrets in your GitHub repository:

- `NPM_TOKEN`: Your npm authentication token
- `CODECOV_TOKEN`: (Optional) Codecov token for coverage reports

## Release Process

### 1. Automated Release (Recommended)

The project uses automated CI/CD pipelines for releases:

```bash
# Create a new version and tag
npm run version:patch    # 1.0.0 -> 1.0.1
npm run version:minor    # 1.0.0 -> 1.1.0
npm run version:major    # 1.0.0 -> 2.0.0

# Push the tag to trigger release
git push origin --tags
```

This will automatically:
- Run all tests and checks
- Build the project
- Publish to npm
- Create a GitHub release

### 2. Manual Release

For manual releases:

```bash
# Run pre-release checks
npm run release:check

# Dry run to see what would be published
npm run release:dry-run

# Publish the release
npm run release:publish
```

### 3. Prerelease

For beta/alpha releases:

```bash
# Create prerelease version
npm run version:prerelease beta  # 1.0.0 -> 1.0.1-beta.0

# Publish with beta tag
npm run release:publish
```

## Build Configuration

### TypeScript Compilation

The project uses TypeScript with strict configuration:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "strict": true,
    "outDir": "./dist"
  }
}
```

### esbuild Bundling

The CLI is bundled using esbuild for optimal performance:

```javascript
{
  entryPoints: ['src/cli/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  minify: true,
  sourcemap: true
}
```

## CI/CD Pipeline

### GitHub Actions Workflows

1. **CI Pipeline** (`.github/workflows/ci.yml`):
   - Runs on every push and PR
   - Tests on multiple Node.js versions (18.x, 20.x)
   - Tests on multiple OS (Ubuntu, Windows, macOS)
   - Runs linting, formatting, and tests
   - Generates coverage reports

2. **Release Pipeline** (`.github/workflows/release.yml`):
   - Triggers on version tags
   - Creates GitHub releases
   - Publishes to npm
   - Uploads release assets

### Pipeline Stages

```mermaid
graph LR
    A[Code Push] --> B[Lint & Format]
    B --> C[Type Check]
    C --> D[Unit Tests]
    D --> E[Build]
    E --> F[Integration Tests]
    F --> G[Publish to NPM]
    G --> H[Create GitHub Release]
```

## Deployment Checklist

Before each release:

- [ ] All tests pass locally
- [ ] Code is properly formatted and linted
- [ ] Version number is updated appropriately
- [ ] CHANGELOG.md is updated
- [ ] Documentation is up to date
- [ ] No security vulnerabilities in dependencies

## Monitoring and Rollback

### Post-Deployment Verification

After deployment:

1. Verify npm package:
```bash
npm info epub-chinese-converter
```

2. Test global installation:
```bash
npm install -g epub-chinese-converter@latest
epub-convert --help
```

3. Test functionality:
```bash
epub-convert sample.epub -o test.epub --verbose
```

### Rollback Procedure

If issues are found after deployment:

1. **Deprecate the problematic version**:
```bash
npm deprecate epub-chinese-converter@1.0.1 "This version has issues, please use 1.0.0"
```

2. **Publish a hotfix**:
```bash
npm run version:patch
npm run release:publish
```

3. **Update documentation** to reflect the changes

## Distribution Channels

### NPM Registry

Primary distribution through npm:
- **Latest**: Stable releases
- **Beta**: Pre-release versions
- **Alpha**: Development versions

### GitHub Releases

Secondary distribution through GitHub:
- Source code archives
- Compiled binaries
- Release notes and changelog

## Performance Considerations

### Bundle Size Optimization

- Use esbuild for efficient bundling
- Exclude unnecessary dependencies
- Minimize external dependencies
- Use tree-shaking where possible

### Installation Speed

- Keep dependency count low
- Use bundled dependencies when appropriate
- Optimize package.json files list

## Security

### Dependency Management

- Regular security audits: `npm audit`
- Automated dependency updates via Dependabot
- Pin dependency versions for reproducible builds

### Access Control

- Limit npm publishing access
- Use 2FA for npm account
- Secure GitHub repository settings
- Protect main branch with required checks

## Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Clear node_modules and reinstall

2. **Publishing Failures**:
   - Verify npm login status
   - Check package version conflicts
   - Ensure all required files are included

3. **CI/CD Issues**:
   - Check GitHub secrets configuration
   - Verify workflow permissions
   - Review action logs for specific errors

### Support Channels

- GitHub Issues for bug reports
- GitHub Discussions for questions
- Email support for security issues