#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PACKAGE_JSON_PATH = path.join(__dirname, '..', 'package.json');

function getCurrentVersion() {
  const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  return packageJson.version;
}

function runCommand(command, description) {
  console.log(`🔄 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ ${description} completed`);
  } catch (error) {
    console.error(`❌ ${description} failed:`, error.message);
    process.exit(1);
  }
}

function checkGitStatus() {
  try {
    const status = execSync('git status --porcelain', { encoding: 'utf8' });
    if (status.trim()) {
      console.error('❌ Working directory is not clean. Please commit or stash your changes.');
      console.log('Uncommitted changes:');
      console.log(status);
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Failed to check git status:', error.message);
    process.exit(1);
  }
}

function checkBranch() {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
    if (branch !== 'main' && branch !== 'master') {
      console.warn(`⚠️  You are on branch '${branch}', not 'main' or 'master'`);
      console.log('Are you sure you want to release from this branch? (Press Ctrl+C to cancel)');
    }
  } catch (error) {
    console.error('❌ Failed to check current branch:', error.message);
    process.exit(1);
  }
}

function validateEnvironment() {
  // Check if npm is logged in
  try {
    execSync('npm whoami', { stdio: 'pipe' });
  } catch (error) {
    console.error('❌ You are not logged in to npm. Please run "npm login" first.');
    process.exit(1);
  }

  // Check if git is configured
  try {
    execSync('git config user.name', { stdio: 'pipe' });
    execSync('git config user.email', { stdio: 'pipe' });
  } catch (error) {
    console.error('❌ Git user name and email are not configured.');
    process.exit(1);
  }
}

function performPreReleaseChecks() {
  console.log('🔍 Performing pre-release checks...');
  
  checkGitStatus();
  checkBranch();
  validateEnvironment();
  
  runCommand('npm run typecheck', 'Type checking');
  runCommand('npm run lint', 'Linting');
  runCommand('npm run format:check', 'Format checking');
  runCommand('npm run test:ci', 'Running tests');
  runCommand('npm run build', 'Building project');
  
  console.log('✅ All pre-release checks passed');
}

function publishToNpm(tag = 'latest') {
  const version = getCurrentVersion();
  console.log(`📦 Publishing v${version} to npm with tag '${tag}'...`);
  
  try {
    if (tag === 'latest') {
      execSync('npm publish', { stdio: 'inherit' });
    } else {
      execSync(`npm publish --tag ${tag}`, { stdio: 'inherit' });
    }
    console.log(`✅ Successfully published v${version} to npm`);
  } catch (error) {
    console.error('❌ Failed to publish to npm:', error.message);
    process.exit(1);
  }
}

function pushToGit() {
  console.log('🚀 Pushing to git...');
  try {
    execSync('git push', { stdio: 'inherit' });
    execSync('git push --tags', { stdio: 'inherit' });
    console.log('✅ Successfully pushed to git');
  } catch (error) {
    console.error('❌ Failed to push to git:', error.message);
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const version = getCurrentVersion();

  console.log(`🚀 EPUB Chinese Converter Release Script`);
  console.log(`📦 Current version: ${version}`);
  console.log('');

  switch (command) {
    case 'check':
      performPreReleaseChecks();
      console.log('✅ Ready for release!');
      break;

    case 'publish':
      const tag = args[1] || (version.includes('-') ? 'beta' : 'latest');
      performPreReleaseChecks();
      publishToNpm(tag);
      pushToGit();
      console.log(`🎉 Successfully released v${version}!`);
      break;

    case 'dry-run':
      performPreReleaseChecks();
      console.log('🧪 Dry run completed - would publish with:');
      console.log(`   Version: ${version}`);
      console.log(`   Tag: ${version.includes('-') ? 'beta' : 'latest'}`);
      break;

    default:
      console.log(`
📦 Release Management Script

Usage:
  node scripts/release.js <command>

Commands:
  check      Run all pre-release checks
  publish    Perform full release (checks + publish + push)
  dry-run    Run checks and show what would be published

Examples:
  node scripts/release.js check
  node scripts/release.js publish
  node scripts/release.js dry-run

Notes:
  - Make sure you're logged in to npm: npm login
  - Make sure your git is configured with user.name and user.email
  - The script will automatically determine the npm tag based on version
    (versions with '-' get 'beta' tag, others get 'latest')
      `);
      break;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  performPreReleaseChecks,
  publishToNpm,
  pushToGit,
  getCurrentVersion
};