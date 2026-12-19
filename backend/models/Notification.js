import { DataTypes } from 'sequelize';

export default function defineNotification(sequelize) {
  return sequelize.define(
    'Notification',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      title: {
        type: DataTypes.STRING(180),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 180],
        },
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      data: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      readAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      dedupeKey: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      tableName: 'notifications',
      underscored: true,
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ['dedupeKey'] },
      },
      indexes: [
        {
          fields: ['userId', 'createdAt'],
          name: 'notifications_user_created_at_idx',
        },
        {
          fields: ['userId', 'readAt'],
          name: 'notifications_user_read_at_idx',
        },
        {
          unique: true,
          fields: ['dedupeKey'],
          name: 'notifications_dedupe_key_unique_idx',
        },
      ],
    },
  );
}
