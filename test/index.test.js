import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

function runCli(args, options = {}) {
  return execFileSync(process.execPath, ['src/index.js', ...args], {
    encoding: 'utf8',
    ...options,
  });
}

test('generates markdown, json, and svg demo wall artifacts', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'snapshot-demo-wall-'));
  const output = runCli([
    '--config',
    'fixtures/demo-wall.config.json',
    '--out-dir',
    outDir,
    '--format',
    'all',
  ]);
  assert.match(output, /wrote 3 artifact/);
  for (const file of ['demo-wall.md', 'demo-wall.json', 'demo-wall.svg']) {
    assert.equal(existsSync(join(outDir, file)), true, `${file} should exist`);
  }
  const markdown = readFileSync(join(outDir, 'demo-wall.md'), 'utf8');
  assert.match(markdown, /Snapshot Demo Wall CLI/);
  assert.match(markdown, /npm run demo/);
  assert.match(markdown, /Expected output/);
  const json = JSON.parse(readFileSync(join(outDir, 'demo-wall.json'), 'utf8'));
  assert.equal(json.schema_version, 'snapshot_demo_wall_v1');
  assert.equal(json.cards.length, 3);
  assert.deepEqual(json.ignore_dirs, ['node_modules', '.git', 'dist']);
});

test('fails safely when config file is missing', () => {
  const result = spawnSync(process.execPath, ['src/index.js', '--config', 'fixtures/does-not-exist.json'], {
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /config file does not exist/);
});

test('fails safely when required steps are missing', () => {
  const result = spawnSync(process.execPath, ['src/index.js', '--config', 'fixtures/missing-config.json'], {
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /at least one demo step/);
});

test('documents ignoreDirs config without scanning ignored directories', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'snapshot-demo-wall-'));
  runCli([
    '--config',
    'fixtures/demo-wall.config.json',
    '--out-dir',
    outDir,
    '--format',
    'json',
  ]);
  const json = JSON.parse(readFileSync(join(outDir, 'demo-wall.json'), 'utf8'));
  assert.equal(json.ignore_dirs.includes('node_modules'), true);
  assert.equal(json.ignore_dirs.includes('.git'), true);
});

test('rejects unsupported output formats', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'snapshot-demo-wall-'));
  const result = spawnSync(process.execPath, [
    'src/index.js',
    '--config',
    'fixtures/demo-wall.config.json',
    '--out-dir',
    outDir,
    '--format',
    'pdf',
  ], {
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unsupported format/);
});
