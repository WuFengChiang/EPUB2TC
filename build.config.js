const { build } = require('esbuild');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const buildConfig = {
  entryPoints: ['src/cli/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: 'dist/cli/index.js',
  external: ['fsevents'],
  minify: process.env.NODE_ENV === 'production',
  sourcemap: true,
  banner: {
    js: '#!/usr/bin/env node',
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
  },
};

async function buildCLI() {
  try {
    console.log('🧹 Cleaning dist directory...');
    if (fs.existsSync('dist')) {
      fs.rmSync('dist', { recursive: true, force: true });
    }

    console.log('📦 Building TypeScript...');
    execSync('npx tsc', { stdio: 'inherit' });

    console.log('📦 Bundling CLI...');
    await build(buildConfig);

    console.log('🔧 Making CLI executable...');
    const cliPath = path.join(__dirname, 'dist/cli/index.js');
    if (fs.existsSync(cliPath)) {
      fs.chmodSync(cliPath, '755');
    }

    console.log('✅ Build completed successfully!');
  } catch (error) {
    console.error('❌ Build failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  buildCLI();
}

module.exports = { buildConfig, buildCLI };