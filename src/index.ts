const { parse } = require('./parse');
const { readFileSync } = require('fs');
const path = require('path');

function getConfigPath(): string {
  return process.env.ENV_CONFIG_PATH || path.resolve(process.cwd(), '.env');
}

// Parse a single env file into a map of its declared keys. A missing override
// file is expected and yields an empty map; a base file that exists but cannot
// be read is a real error and is surfaced to the caller.
function load(filePath: string, required = false): Map<string, string> {
  let contents: string;
  try {
    contents = readFileSync(filePath, { encoding: 'utf8' });
  } catch (error) {
    if (required) {
      console.error(`Failed to read .env (${filePath})`);
      throw error;
    }
    return new Map();
  }
  const [parsed] = parse(contents);
  return parsed;
}

// Load env files as a layered cascade, with `process.env` as the single source
// of truth for values. We do this on require rather than relying on Node's
// `--env-file` flags, which only apply to the process invocation that remembers
// to pass them. That split — a config library always loading the base file on
// require, but overrides only loading when a flag was on the command line — is
// exactly what lets a "naked" `node script.js` run with base defaults yet
// silently miss its overrides. Loading the whole cascade on require means every
// entry point, server or one-off script, resolves config the same way.
//
// Precedence, highest first:
//   1. process.env (real shell vars)   always wins
//   2. .env.local                       machine-local, gitignored
//   3. .env.${ENV_NAME}                 per-environment (e.g. staging/production)
//   4. .env                             base defaults
//
// We apply the files in that order and only write a key that is not already
// present, so the highest-precedence source claims each key first. Values are
// always strings, so an empty declaration is written as '' (matching Node's
// own `--env-file`): declaring a key in any file means it exists in the
// environment, and an override can blank a base value by declaring it empty.
const configPath = getConfigPath();
const configDir = path.dirname(configPath);

const base = load(configPath, true);

// ENV_NAME may come from the shell or be declared in the base file itself.
const envName = process.env.ENV_NAME || base.get('ENV_NAME');

const files: Map<string, string>[] = [
  load(path.resolve(configDir, '.env.local')),
  envName ? load(path.resolve(configDir, `.env.${envName}`)) : new Map(),
  base,
];

// The set of keys our files declare. `getAll`/`getPublic` project these out of
// `process.env` so the ambient environment (PATH, HOME, ...) never leaks in.
const keys = new Set<string>();

for (const file of files) {
  for (const [key, value] of file) {
    keys.add(key);
    if (!(key in process.env)) {
      process.env[key] = value ?? '';
    }
  }
}

export function get(variable: string): string;
export function get(variable: string, as: 'number'): number;
export function get(variable: string, as: 'boolean'): boolean;
export function get(variable: string, as: 'integer'): number;
export function get(variable: string, as: 'float'): number;
export function get(variable: string, as: 'date'): Date;
export function get(variable: string, as: 'json'): any;
export function get(variable: string, as = 'string'): string | number | boolean | Date | any {
  if (!variable) {
    throw new Error('Calling get with null or undefined argument');
  }

  const value = process.env[variable];

  if (value === undefined) {
    throw Error(
      `Configuration variable "${variable}" is not exposed as environment variable nor was a default provided in \`.env\``
    );
  }

  if (as === 'string') return value;
  if (as === 'boolean') return ['true', '1'].includes(value.toLowerCase());
  if (['number', 'float', 'integer'].includes(as)) return Number(value);
  if (as === 'float') return parseFloat(value);
  if (as === 'date') return new Date(Date.parse(value));
  if (as === 'json') return JSON.parse(value);

  throw Error(`Unknown formatting config.get(${variable}, ${as})`);
}

export function getAll(): { [key: string]: string } {
  const result: { [key: string]: string } = {};
  for (const key of keys) {
    result[key] = process.env[key];
  }
  return result;
}

export function getPublic(): { [key: string]: string } {
  const result: { [key: string]: string } = {};

  const publicPrefixes = resolvePublicPrefixes();

  for (const key of keys) {
    const isPublic = publicPrefixes.some((prefix) => {
      return key.startsWith(prefix);
    });

    if (isPublic) {
      result[key] = process.env[key];
    }
  }
  return result;
}

export function has(variable: string): boolean {
  return variable in process.env;
}

export default {
  get,
  getAll,
  getPublic,
  has,
};

function resolvePublicPrefixes() {
  const { ENV_PUBLIC_PREFIXES } = process.env;

  if (ENV_PUBLIC_PREFIXES) {
    return ENV_PUBLIC_PREFIXES.split(',');
  } else {
    return ['APP_', 'PUBLIC_'];
  }
}
