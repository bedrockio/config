const path = require('path');

const assert = require('assert');
const { it, describe } = require('node:test');

// Base declares ENV_NAME=staging, so the cascade is:
//   .env  ->  .env.staging  ->  .env.local   (later wins)
process.env.ENV_CONFIG_PATH = path.join(__dirname, '../fixtures/cascade/.env');

const { getAll, get, has } = require('../lib/index');

describe('cascade precedence', () => {
  it('keeps a base-only value', () => {
    assert.equal(get('BASE_ONLY'), 'base');
  });

  it('lets the environment-specific file override the base', () => {
    assert.equal(get('OVERRIDE_BY_ENV'), 'staging');
  });

  it('lets .env.local override the base', () => {
    assert.equal(get('OVERRIDE_BY_LOCAL'), 'local');
  });

  it('lets .env.local win over the environment-specific file', () => {
    assert.equal(get('ALL_THREE'), 'local');
  });

  it('selects the environment file named by the base ENV_NAME', () => {
    assert.equal(get('SELECTED'), 'staging');
  });
});

describe('cascade keyset', () => {
  it('includes keys that only exist in an override file', () => {
    assert.equal(get('LOCAL_ONLY'), 'local');
    assert.ok('LOCAL_ONLY' in getAll());
  });

  it('does not leak ambient process.env into getAll', () => {
    // PATH is in the real environment but was never declared in a file.
    assert.ok(!('PATH' in getAll()));
  });
});

describe('override to empty', () => {
  it('lets an override blank out a base value', () => {
    // Base sets FILLED=has_value; .env.local sets FILLED= (empty). The empty
    // declaration wins and is present in the environment as an empty string.
    assert.equal(get('FILLED'), '');
    assert.equal(has('FILLED'), true);
  });
});
