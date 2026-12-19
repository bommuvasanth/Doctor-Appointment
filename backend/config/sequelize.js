import { QueryTypes, Sequelize } from 'sequelize';
import { getDatabaseConfig } from './database.js';
import { initializeModels } from '../models/index.js';

export function initializeSequelize() {
  const { url, ...config } = getDatabaseConfig();
  const sequelize = url
    ? new Sequelize(url, config)
    : new Sequelize(config);
  const models = initializeModels(sequelize);

  return {
    sequelize,
    models,
  };
}

export async function testConnection(sequelize) {
  await sequelize.authenticate();
  console.log('Database connection established successfully');
  return true;
}

export async function assertDatabaseReady(sequelize) {
  const [schema] = await sequelize.query(`
    SELECT
      to_regclass('appointment_reminders') AS reminder_table,
      to_regclass('notifications_dedupe_key_unique_idx') AS notification_dedupe_index
  `, { type: QueryTypes.SELECT });
  if (!schema?.reminder_table || !schema?.notification_dedupe_index) {
    throw new Error('Database schema is not current. Run `npm run db:migrate` before starting the API.');
  }
}

export default initializeSequelize;
