#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PACKAGE_JSON_PATH = path.join(__dirname, '..', 'package.json');
const CHANGELOG_PATH = path.join(__dirname, '..', 'CHANGELOG.md');

function getCurrentVersion() {
  const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  return packageJson.version;
}

function updateChangelog(version, type) {
  if (!fs.existsSync(CHANGELOG_PATH)) {
    console.warn('CHANGELOG.md not found, skipping changelog update');
    return;
  }

  const changelog = fs.readFileSync(CHANGELOG_PATH, 'utf8');
  const today = new Date().toISOString().split('T')[0];
  
  // Replace [Unreleased] with the new version
  const updatedChangelog = changelog.replace(
    '## [Unreleased]',
    `## [Unreleased]\n\n## [${version}] - ${today}`
  );

  fs.writeFileSync(CHANGELOG_PATH, updatedChangelog);
  console.log(`✅ Updated CHANGELOG.md for version ${version}`);
}

function createGitTag(version) {
  try {
    execSync(`git add .`, { stdio: 'inherit' });
    execSync(`git commit -m "chore: release v${version}"`, { stdio: 'inherit' });
    execSync(`git tag -a v${version} -m "Release v${version}"`, { stdio: 'inherit' });
    console.log(`✅ Created git tag v${version}`);
  } catch (error) {
    console.error('❌ Failed to create git tag:', error.message);
    process.exit(1);
  }
}

function validateVersion(version) {
  const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*)?$/;
  if (!semverRegex.test(version)) {
    console.error('❌ Invalid version format. Use semantic versioning (e.g., 1.0.0, 1.0.0-beta.1)');
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'patch':
    case 'minor':
    case 'major':
      try {
        console.log(`🚀 Creating ${command} release...`);
        execSync(`npm version ${command} --no-git-tag-version`, { stdio: 'inherit' });
        const newVersion = getCurrentVersion();
        updateChangelog(newVersion, command);
        createGitTag(newVersion);
        console.log(`✅ Successfully created ${command} release v${newVersion}`);
      } catch (error) {
        console.error(`❌ Failed to create ${command} release:`, error.message);
        process.exit(1);
      }
      break;

    case 'prerelease':
      try {
        const prereleaseId = args[1] || 'beta';
        console.log(`🚀 Creating prerelease with id: ${prereleaseId}...`);
        execSync(`npm version prerelease --preid=${prereleaseId} --no-git-tag-version`, { stdio: 'inherit' });
        const newVersion = getCurrentVersion();
        updateChangelog(newVersion, 'prerelease');
        createGitTag(newVersion);
        console.log(`✅ Successfully created prerelease v${newVersion}`);
      } catch (error) {
        console.error('❌ Failed to create prerelease:', error.message);
        process.exit(1);
      }
      break;

    case 'set':
      const version = args[1];
      if (!version) {
        console.error('❌ Please provide a version number');
        process.exit(1);
      }
      validateVersion(version);
      try {
        console.log(`🚀 Setting version to ${version}...`);
        execSync(`npm version ${version} --no-git-tag-version`, { stdio: 'inherit' });
        updateChangelog(version, 'manual');
        createGitTag(version);
        console.log(`✅ Successfully set version to v${version}`);
      } catch (error) {
        console.error('❌ Failed to set version:', error.message);
        process.exit(1);
      }
      break;

    case 'current':
      console.log(`Current version: ${getCurrentVersion()}`);
      break;

    default:
      console.log(`
📦 Version Management Script

Usage:
  node scripts/version.js <command> [options]

Commands:
  patch                 Increment patch version (1.0.0 -> 1.0.1)
  minor                 Increment minor version (1.0.0 -> 1.1.0)
  major                 Increment major version (1.0.0 -> 2.0.0)
  prerelease [id]       Create prerelease (1.0.0 -> 1.0.1-beta.0)
  set <version>         Set specific version
  current               Show current version

Examples:
  node scripts/version.js patch
  node scripts/version.js minor
  node scripts/version.js major
  node scripts/version.js prerelease alpha
  node scripts/version.js set 1.2.3
  node scripts/version.js current
      `);
      break;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  getCurrentVersion,
  updateChangelog,
  createGitTag,
  validateVersion
};