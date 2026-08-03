#!/usr/bin/env node
// Cross-platform replacement for the old inline PowerShell build:chromium/build:firefox
// scripts: clears dist-<target>/, copies the shared dist/ build into it, swaps in the
// platform-specific manifest, zips it into packages/, then removes the shared dist/.
import { readFileSync, writeFileSync, rmSync, cpSync, copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const target = process.argv[2];
if (target !== 'chromium' && target !== 'firefox') {
  console.error('Usage: node scripts/package-extension.mjs <chromium|firefox>');
  process.exit(1);
}

const root = process.cwd();
const distDir = join(root, 'dist');
const targetDir = join(root, `dist-${target}`);
const manifestSrc = join(root, `manifest-${target === 'chromium' ? 'chrome' : 'firefox'}.json`);
const packagesDir = join(root, 'packages');
const zipPath = join(packagesDir, `echoparrot-${target}.zip`);

rmSync(targetDir, { recursive: true, force: true });
mkdirSync(targetDir, { recursive: true });

cpSync(distDir, targetDir, { recursive: true });

copyFileSync(manifestSrc, join(targetDir, 'manifest.json'));

mkdirSync(packagesDir, { recursive: true });

const files = {};
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      const zipEntryPath = relative(targetDir, full).split('\\').join('/');
      files[zipEntryPath] = readFileSync(full);
    }
  }
}
walk(targetDir);

const zipped = zipSync(files, { level: 9 });
writeFileSync(zipPath, zipped);

rmSync(distDir, { recursive: true, force: true });

console.log(`Packaged dist-${target}/ -> ${relative(root, zipPath)}`);
