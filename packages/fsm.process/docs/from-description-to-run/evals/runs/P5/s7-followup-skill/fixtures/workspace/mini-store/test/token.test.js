import { test } from 'node:test';
import assert from 'node:assert';
import { isValid } from '../src/token.js';
test('a token with an id is valid', () => assert.ok(isValid({ id: 't1' })));
