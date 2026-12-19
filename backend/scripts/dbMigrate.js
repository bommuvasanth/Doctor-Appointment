import '../config/env.js';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Sequelize } from 'sequelize';
import { initializeSequelize } from '../config/sequelize.js';
import { ensureTrackingTable, getAppliedNames, withTransaction } from './migrationRunner.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = path.resolve(scriptDirectory, '../migrations');
const action = process.argv[2] || 'up';
const { sequelize } = initializeSequelize();

try {
  await sequelize.authenticate();
  const queryInterface = sequelize.getQueryInterface();
  await ensureTrackingTable(queryInterface, 'SequelizeMeta');
  const files = (await readdir(migrationsDirectory))
    .filter((name) => name.endsWith('.js'))
    .sort();
  const applied = await getAppliedNames(sequelize, 'SequelizeMeta');

  if (action === 'down') {
    const name = files.filter((file) => applied.has(file)).at(-1);
    if (!name) {
      console.log('No migrations to roll back.');
    } else {
      const migration = await import(pathToFileURL(path.join(migrationsDirectory, name)));
      if (typeof migration.down !== 'function') {
        throw new Error(`Migration ${name} does not export a down function`);
      }
      await sequelize.transaction(async (transaction) => {
        await migration.down(withTransaction(queryInterface, transaction), Sequelize);
        await queryInterface.bulkDelete('SequelizeMeta', { name }, { transaction });
      });
      console.log(`Rolled back ${name}`);
    }
  } else if (action === 'up') {
    const pending = files.filter((file) => !applied.has(file));
    for (const name of pending) {
      const migration = await import(pathToFileURL(path.join(migrationsDirectory, name)));
      if (typeof migration.up !== 'function') {
        throw new Error(`Migration ${name} does not export an up function`);
      }
      await sequelize.transaction(async (transaction) => {
        await migration.up(withTransaction(queryInterface, transaction), Sequelize);
        await queryInterface.bulkInsert('SequelizeMeta', [{ name }], { transaction });
      });
      console.log(`Applied ${name}`);
    }
    if (pending.length === 0) console.log('Database schema is up to date.');
  } else {
    throw new Error(`Unsupported migration action: ${action}`);
  }
} finally {
  await sequelize.close();
}
