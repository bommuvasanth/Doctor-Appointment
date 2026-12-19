const PLATFORM_SETTING_ID = '00000000-0000-4000-8000-000000000001';

export async function up(queryInterface) {
  const timestamp = new Date();

  await queryInterface.bulkInsert('app_settings', [
    {
      id: PLATFORM_SETTING_ID,
      key: 'platform_name',
      value: JSON.stringify({ label: 'Healthcare' }),
      description: 'Public name of the application.',
      created_at: timestamp,
      updated_at: timestamp,
    },
  ]);
}

export async function down(queryInterface) {
  await queryInterface.bulkDelete('app_settings', {
    id: PLATFORM_SETTING_ID,
  });
}
