import '../config/env.js';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Sequelize } from 'sequelize';
import { initializeSequelize } from '../config/sequelize.js';
import { ensureTrackingTable, getAppliedNames, withTransaction } from './migrationRunner.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const seedersDirectory = path.resolve(scriptDirectory, '../seeders');
const { sequelize } = initializeSequelize();

try {
  await sequelize.authenticate();
  const queryInterface = sequelize.getQueryInterface();
  const tables = await queryInterface.showAllTables();
  const hasSettingsTable = tables.some((table) => {
    const name = typeof table === 'string' ? table : table.tableName || table.name;
    return String(name).split('.').pop().replaceAll('"', '').toLowerCase() === 'app_settings';
  });
  if (!hasSettingsTable) {
    throw new Error('Database schema is missing. Run `npm run db:migrate` before seeding.');
  }
  await ensureTrackingTable(queryInterface, 'SequelizeData');
  const files = (await readdir(seedersDirectory))
    .filter((name) => name.endsWith('.js'))
    .sort();
  const applied = await getAppliedNames(sequelize, 'SequelizeData');
  const pending = files.filter((file) => !applied.has(file));

  for (const name of pending) {
    const seeder = await import(pathToFileURL(path.join(seedersDirectory, name)));
    if (typeof seeder.up !== 'function') {
      throw new Error(`Seeder ${name} does not export an up function`);
    }
    await sequelize.transaction(async (transaction) => {
      await seeder.up(withTransaction(queryInterface, transaction), Sequelize);
      await queryInterface.bulkInsert('SequelizeData', [{ name }], { transaction });
    });
    console.log(`Applied ${name}`);
  }
  if (pending.length === 0) console.log('Database seed data is up to date.');
} finally {
  await sequelize.close();
}
