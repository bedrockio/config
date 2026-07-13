const path = require('path');

const assert = require('assert');
const { it, describe } = require('node:test');

// A real shell ENV_NAME overrides the one declared in the base file, so the
// cascade here is .env -> .env.production -> .env.local. A real shell value
// also wins over every file at read time.
process.env.ENV_NAME = 'production';
process.env.SHELL_OVERRIDE = 'from_shell';
process.env.ENV_CONFIG_PATH = path.join(__dirname, '../fixtures/cascade/.env');

const { get } = require('../lib/index');

describe('shell precedence', () => {
  it('selects the environment file named by the shell ENV_NAME', () => {
    // Base declares ENV_NAME=staging, but the shell says production.
    assert.equal(get('SELECTED'), 'production');
  });

  it('lets a real shell variable win over the files', () => {
    // Base has from_base, .env.local has from_local, shell has from_shell.
    assert.equal(get('SHELL_OVERRIDE'), 'from_shell');
  });

  it('still applies .env.local for keys the shell does not set', () => {
    assert.equal(get('ALL_THREE'), 'local');
  });
});
