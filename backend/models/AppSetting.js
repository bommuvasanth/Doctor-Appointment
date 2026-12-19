import { DataTypes } from 'sequelize';

export default function defineAppSetting(sequelize) {
  return sequelize.define(
    'AppSetting',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      key: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 120],
        },
      },
      value: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
    },
    {
      tableName: 'app_settings',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['key'],
          name: 'app_settings_key_unique_idx',
        },
      ],
    },
  );
}
