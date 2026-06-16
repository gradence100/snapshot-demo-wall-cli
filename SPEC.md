# Snapshot Demo Wall CLI Spec

## Source Candidate

- Candidate: `5-01`
- Project ID: `external-signal.snapshot-demo-wall-cli`
- Package: `snapshot-demo-wall-cli`
- Release target: GitHub repository through the external-signal release gate broker only.

## Product Contract

`Snapshot Demo Wall CLI` turns a local JSON launch-demo config into deterministic README assets:

- `docs/assets/demo-wall.md`
- `docs/assets/demo-wall.json`
- `docs/assets/demo-wall.svg`

The MVP intentionally avoids Playwright/Puppeteer and desktop screenshot capture. The output is text/SVG so it remains deterministic in CI and safe for local-only use.

## Config Contract

A config file must include:

- `title`: string
- `subtitle`: optional string
- `steps`: 1-6 step objects
- each step requires `title`, `command`, and `expected`
- `ignoreDirs`: optional array preserved in the generated JSON proof artifact; it documents directories the launch evidence should not inspect and the CLI does not recursively scan them.

Invalid configs fail with a non-zero exit code and a precise error message.

## CLI Contract

```bash
node src/index.js --config fixtures/demo-wall.config.json --out-dir docs/assets --format all
```

Options:

- `--config PATH`: JSON config path; defaults to `snapshot-demo-wall.config.json`.
- `--out-dir PATH`: output directory; defaults to `docs/assets`.
- `--format markdown|json|svg|all`: output format; defaults to `markdown`.

## Acceptance Evidence

- `npm test` passes success and negative fixtures.
- `npm run pack:smoke` proves publishable package contents.
- `npm run demo` writes Markdown, JSON, and SVG artifacts.
- Missing config, missing steps, and unsupported format fail safely.
- `ignoreDirs` behavior is covered by tests and documented as non-scanning metadata.
- No GitHub writes, package publishing, network calls, browser launch, desktop capture, or token reads are performed by the CLI.

## Alternatives And Differentiation

Compared with generic screenshot tools, this project generates a launch story, not raw screenshots. Compared with hosted screenshot/sharing products, it is local-only and repository-native. Compared with README linters, it creates committed demo assets plus failure-path tests.

## Release Readiness

- README names target user, pain, quickstart, expected output, verification, alternatives, safety boundary, and license.
- CI covers Node 18/20/22.
- Governance files are present: `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, issue template, and PR template.
- Release tag derives from package version `0.1.0`.
