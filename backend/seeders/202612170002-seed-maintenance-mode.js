const MAINTENANCE_SETTING_ID = '00000000-0000-4000-8000-000000000002';

export async function up(queryInterface) {
  const timestamp = new Date();

  await queryInterface.bulkInsert('app_settings', [
    {
      id: MAINTENANCE_SETTING_ID,
      key: 'maintenance_mode',
      value: JSON.stringify({ enabled: false }),
      description: 'Whether the application is in maintenance mode.',
      created_at: timestamp,
      updated_at: timestamp,
    },
  ]);
}

export async function down(queryInterface) {
  await queryInterface.bulkDelete('app_settings', {
    id: MAINTENANCE_SETTING_ID,
  });
}
