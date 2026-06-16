# Snapshot Demo Wall CLI

Generate a deterministic README demo wall from a tiny local JSON config. It is built for independent open-source maintainers who need launch-ready demo assets without writing Playwright/Puppeteer scripts, uploading screenshots, or tuning a design tool.

## Target User

Independent maintainers and 2-5 person teams preparing a developer-tool release who need a clear visual first-run story for their README in under five minutes.

## Pain

README demos are often the last release task: capture screenshots, annotate steps, align spacing, and rewrite expected output. Generic screenshot tools can capture a page, but they do not produce a copyable README story with commands, expected output, and failure-path proof.

## Why This Exists Now

`Snapshot Demo Wall CLI` narrows the problem: describe the launch demo in a small JSON file, then generate Markdown, JSON, and SVG artifacts that can be committed under `docs/assets/`. It avoids browser dependencies and uses deterministic text/SVG output so CI can test it reliably.

## Install / Quickstart

```bash
npm install
npm run demo
```

Expected output:

```text
snapshot-demo-wall-cli wrote 3 artifact(s) to .../docs/assets
- .../docs/assets/demo-wall.md
- .../docs/assets/demo-wall.json
- .../docs/assets/demo-wall.svg
```

Use the CLI directly:

```bash
node src/index.js --config fixtures/demo-wall.config.json --out-dir docs/assets --format all
```

## Demo Config

```json
{
  "title": "Snapshot Demo Wall CLI",
  "subtitle": "A five-minute launch asset for open-source maintainers.",
  "ignoreDirs": ["node_modules", ".git", "dist"],
  "steps": [
    {
      "title": "Install",
      "command": "npm install",
      "expected": "Dependencies install without external service credentials."
    },
    {
      "title": "Generate",
      "command": "npm run demo",
      "expected": "docs/assets/demo-wall.md, .json, and .svg are written."
    }
  ]
}
```

## Verification

```bash
npm test
npm run pack:smoke
node src/index.js --config fixtures/demo-wall.config.json --out-dir docs/assets --format all
node src/index.js --config fixtures/missing-config.json
```

- `npm test` covers successful generation, missing config, missing steps, and unsupported output formats.
- Config behavior is explicit: a missing config file fails with `config file does not exist`, and `ignoreDirs` is preserved as documented metadata without scanning ignored directories.
- `npm run pack:smoke` proves the package contains `src`, `fixtures`, `docs`, README, SPEC, governance files, and CI templates.
- `fixtures/missing-config.json` is the negative fixture proving the tool fails safely instead of silently producing a weak demo.

## Alternatives And Differentiation

| Alternative | What It Does | Difference |
| --- | --- | --- |
| Playwright/Puppeteer screenshots | Capture browser pages | This project does not require a browser install, a running app, or a screenshot script. |
| CleanShot/CloudApp-style tools | Produce polished screenshots or hosted sharing links | This stays local and repo-native: Markdown, JSON, and SVG files are written directly to `docs/assets/`. |
| Generic README linters | Check headings or keywords | This generates launch assets with commands and expected output, then tests success and failure paths. |
| Manual launch checklist | Relies on maintainer discipline | This turns the checklist into deterministic files that CI can regenerate. |

## Safety Boundary

- Reads only the config path supplied by the user.
- Writes only to the requested output directory.
- `ignoreDirs` is treated as metadata for the generated proof artifact; the CLI does not recursively scan the project.
- Does not call GitHub, create repositories, publish packages, upload files, launch browsers, or capture the desktop.
- Does not inspect source files, `.env`, tokens, or arbitrary project directories.

## Release Evidence

- Node CI matrix: 18, 20, 22 in `.github/workflows/ci.yml`.
- Failure-path proof: missing config, missing steps, and unsupported format tests.
- Package smoke: `npm run pack:smoke`.
- Governance: `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, issue template, and PR template.

## License

MIT.
