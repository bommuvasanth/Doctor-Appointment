import test from 'node:test';
import assert from 'node:assert/strict';
import { withTransaction } from '../scripts/migrationRunner.js';

test('migration runner passes transactions to schema changes and SQL statements', async () => {
  const transaction = { id: 'transaction' };
  const calls = [];
  const queryInterface = {
    createTable(...args) {
      calls.push(['createTable', args]);
    },
    sequelize: {
      query(...args) {
        calls.push(['query', args]);
      },
    },
  };
  const transactionalQueryInterface = withTransaction(queryInterface, transaction);
  const columns = { name: { type: 'string' } };

  transactionalQueryInterface.createTable('SequelizeMeta', columns);
  await transactionalQueryInterface.sequelize.query('SELECT 1');

  assert.equal(calls[0][1][1], columns);
  assert.equal(calls[0][1][2].transaction, transaction);
  assert.equal(calls[1][1][1].transaction, transaction);
});
