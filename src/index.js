#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DEFAULT_CONFIG = 'snapshot-demo-wall.config.json';
const DEFAULT_OUT_DIR = 'docs/assets';

function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(helpText());
    return 0;
  }

  const configPath = resolve(options.config || DEFAULT_CONFIG);
  const config = readConfig(configPath);
  const wall = buildDemoWall(config);
  const outDir = resolve(options.outDir || config.outDir || DEFAULT_OUT_DIR);
  const format = options.format || config.format || 'markdown';
  const outputs = writeOutputs(outDir, wall, format);

  console.log(`snapshot-demo-wall-cli wrote ${outputs.length} artifact(s) to ${outDir}`);
  for (const output of outputs) console.log(`- ${output}`);
  return 0;
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--config') options.config = readArgValue(argv, ++index, arg);
    else if (arg === '--out-dir') options.outDir = readArgValue(argv, ++index, arg);
    else if (arg === '--format') options.format = readArgValue(argv, ++index, arg);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function readArgValue(argv, index, option) {
  const value = argv[index];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${option}`);
  return value;
}

function readConfig(configPath) {
  if (!existsSync(configPath)) {
    throw new Error(`config file does not exist: ${configPath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (error) {
    throw new Error(`failed to parse config JSON: ${error.message}`);
  }

  const steps = Array.isArray(parsed.steps) ? parsed.steps : [];
  if (steps.length === 0) throw new Error('config must include at least one demo step');
  if (steps.length > 6) throw new Error('config may include at most 6 demo steps for README readability');
  for (const [index, step] of steps.entries()) {
    if (!stringValue(step.title)) throw new Error(`steps[${index}].title is required`);
    if (!stringValue(step.command)) throw new Error(`steps[${index}].command is required`);
    if (!stringValue(step.expected)) throw new Error(`steps[${index}].expected is required`);
  }

  return {
    title: stringValue(parsed.title) || 'Demo Wall',
    subtitle: stringValue(parsed.subtitle) || 'A deterministic README demo wall.',
    theme: stringValue(parsed.theme) || 'terminal',
    ignoreDirs: Array.isArray(parsed.ignoreDirs)
      ? parsed.ignoreDirs.map(stringValue).filter(Boolean)
      : [],
    outDir: stringValue(parsed.outDir),
    format: stringValue(parsed.format),
    steps,
  };
}

function buildDemoWall(config) {
  const cards = config.steps.map((step, index) => ({
    number: index + 1,
    title: stringValue(step.title),
    command: stringValue(step.command),
    expected: stringValue(step.expected),
    note: stringValue(step.note),
  }));
  return {
    schema_version: 'snapshot_demo_wall_v1',
    generated_at: new Date().toISOString(),
    title: config.title,
    subtitle: config.subtitle,
    theme: config.theme,
    ignore_dirs: config.ignoreDirs,
    cards,
  };
}

function writeOutputs(outDir, wall, format) {
  mkdirSync(outDir, { recursive: true });
  const outputs = [];
  const normalized = format.toLowerCase();
  if (normalized === 'markdown' || normalized === 'all') {
    const path = resolve(outDir, 'demo-wall.md');
    writeFileSync(path, renderMarkdown(wall), 'utf8');
    outputs.push(path);
  }
  if (normalized === 'json' || normalized === 'all') {
    const path = resolve(outDir, 'demo-wall.json');
    writeFileSync(path, JSON.stringify(wall, null, 2) + '\n', 'utf8');
    outputs.push(path);
  }
  if (normalized === 'svg' || normalized === 'all') {
    const path = resolve(outDir, 'demo-wall.svg');
    writeFileSync(path, renderSvg(wall), 'utf8');
    outputs.push(path);
  }
  if (outputs.length === 0) throw new Error(`unsupported format: ${format}`);
  return outputs;
}

function renderMarkdown(wall) {
  const lines = [
    `# ${wall.title}`,
    '',
    wall.subtitle,
    '',
    '| Step | Command | Expected output |',
    '| --- | --- | --- |',
    ...wall.cards.map((card) => `| ${card.number}. ${card.title} | \`${escapeMarkdown(card.command)}\` | ${escapeMarkdown(card.expected)} |`),
    '',
    '<details>',
    '<summary>Copyable demo steps</summary>',
    '',
    '```bash',
    ...wall.cards.map((card) => card.command),
    '```',
    '',
    '</details>',
    '',
  ];
  return lines.join('\n');
}

function renderSvg(wall) {
  const width = 960;
  const rowHeight = 126;
  const height = 150 + wall.cards.length * rowHeight;
  const cards = wall.cards.map((card, index) => {
    const y = 112 + index * rowHeight;
    return `
  <g transform="translate(48 ${y})">
    <rect width="864" height="96" rx="18" fill="#111827" stroke="#38bdf8" stroke-width="2"/>
    <circle cx="42" cy="48" r="24" fill="#38bdf8"/>
    <text x="42" y="56" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">${card.number}</text>
    <text x="88" y="34" font-size="24" font-weight="700" fill="#f8fafc">${escapeXml(card.title)}</text>
    <text x="88" y="61" font-size="17" fill="#bae6fd">${escapeXml(card.command)}</text>
    <text x="88" y="84" font-size="16" fill="#d1fae5">${escapeXml(card.expected)}</text>
  </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(wall.title)}">
  <rect width="960" height="${height}" fill="#020617"/>
  <text x="48" y="58" font-size="34" font-weight="800" fill="#f8fafc">${escapeXml(wall.title)}</text>
  <text x="48" y="88" font-size="18" fill="#cbd5e1">${escapeXml(wall.subtitle)}</text>${cards}
</svg>
`;
}

function helpText() {
  return `snapshot-demo-wall-cli

Generate a deterministic README demo wall from a small local JSON config.

Usage:
  snapshot-demo-wall-cli --config snapshot-demo-wall.config.json --out-dir docs/assets --format all

Options:
  --config PATH   JSON config with title, subtitle, and steps
  --out-dir PATH  Output directory, default docs/assets
  --format NAME   markdown, json, svg, or all
`;
}

function escapeMarkdown(value) {
  return String(value).replaceAll('|', '\\|');
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function stringValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`snapshot-demo-wall-cli: ${error.message}`);
  process.exitCode = 1;
}
