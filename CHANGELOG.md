# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 4.0.0

### 2026-07-13

### Added

- Layered env files: `.env`, `.env.${ENV_NAME}`, `.env.local` loaded on require
  (later wins), so bare scripts resolve config the same as the server. See the
  README "Philosophy" section.

### Changed

- `process.env` is now the single source of truth; values are read from it
  rather than a separate store.
- Empty declarations are stored as `''` (matching `--env-file`), so `KEY=` in an
  override blanks a base value. `get` returns `''` and `has` returns `true` for
  these (were `null` / `false`).

### Removed

- The `onlyParsed` argument to `getAll` / `getPublic`.
- The `env.conf` fallback; the base path is `ENV_CONFIG_PATH` or `<cwd>/.env`.

## 3.0.0

### 2026-01-14

### Changed

- Renamed `getAllPublic` to `getPublic`.
- Public key prefixes are configurable via `ENV_PUBLIC_PREFIXES` (comma
  separated), defaulting to `APP_,PUBLIC_`.

### Added

- Default export so ES module consumers can use
  `import config from '@bedrockio/config'`.

### Removed

- Dropped Jest in favor of the built-in `node:test` runner.
