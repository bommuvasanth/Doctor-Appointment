import test from 'node:test';
import assert from 'node:assert/strict';
import { getDatabaseConfig } from '../config/database.js';

test('PostgreSQL configuration reads DB environment variables and validates SSL', () => {
  const config = getDatabaseConfig({
    DB_HOST: 'db.example.test',
    DB_PORT: '5544',
    DB_NAME: 'appointments',
    DB_USER: 'app_user',
    DB_PASSWORD: 'local-test-value',
    DB_SSL: 'true',
    DB_SSL_REJECT_UNAUTHORIZED: 'false',
  });

  assert.equal(config.dialect, 'postgres');
  assert.equal(config.host, 'db.example.test');
  assert.equal(config.port, 5544);
  assert.equal(config.database, 'appointments');
  assert.equal(config.username, 'app_user');
  assert.equal(config.dialectOptions.ssl.rejectUnauthorized, false);
});

test('PostgreSQL configuration accepts DATABASE_URL and fails fast when absent', () => {
  const config = getDatabaseConfig({ DATABASE_URL: 'postgres://app:secret@db.example.test/appointments' });
  assert.equal(config.url, 'postgres://app:secret@db.example.test/appointments');
  assert.throws(
    () => getDatabaseConfig({}),
    /DB_HOST, DB_NAME, DB_USER or DATABASE_URL/,
  );
  assert.throws(
    () => getDatabaseConfig({ DB_HOST: 'localhost', DB_NAME: 'app', DB_USER: 'app', DB_PORT: '0' }),
    /DB_PORT must be an integer/,
  );
});
